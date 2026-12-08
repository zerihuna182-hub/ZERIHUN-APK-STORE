package com.zerihun.apkstore.data.download

import android.content.Context
import android.content.Intent
import android.os.Environment
import androidx.core.content.FileProvider
import com.zerihun.apkstore.data.model.AppItem
import com.zerihun.apkstore.data.remote.StoreApiService
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Request
import java.io.File
import java.io.FileOutputStream
import java.io.IOException

sealed class DownloadState {
    data object Idle : DownloadState()
    data class Downloading(val progressPercent: Int) : DownloadState()
    data class Completed(val file: File) : DownloadState()
    data class Failed(val message: String) : DownloadState()
}

class ApkDownloadManager(
    private val context: Context,
    private val apiService: StoreApiService,
) {
    suspend fun downloadAndPrepareApk(
        app: AppItem,
        onProgress: (Int) -> Unit,
    ): File = withContext(Dispatchers.IO) {
        val downloadDir = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
            ?: File(context.cacheDir, "apks").apply { mkdirs() }
        val safeName = app.fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
        val targetFile = File(downloadDir, safeName)

        val downloadUrl = apiService.resolveUrl("/api/apps/${app.id}/download")
        val request = Request.Builder().url(downloadUrl).get().build()

        apiService.httpClient.newCall(request).execute().use { response ->
            if (!response.isSuccessful) {
                throw IOException("Server returned HTTP ${response.code} while fetching APK.")
            }
            val body = response.body ?: throw IOException("Empty APK stream from server.")
            val totalBytes = body.contentLength().takeIf { it > 0 } ?: app.fileSize

            body.byteStream().use { input ->
                FileOutputStream(targetFile).use { output ->
                    val buffer = ByteArray(16 * 1024)
                    var downloaded = 0L
                    var read: Int
                    while (input.read(buffer).also { read = it } != -1) {
                        output.write(buffer, 0, read)
                        downloaded += read
                        if (totalBytes > 0) {
                            val pct = ((downloaded * 100) / totalBytes).toInt().coerceIn(0, 100)
                            onProgress(pct)
                        }
                    }
                    output.flush()
                }
            }
        }

        if (!targetFile.exists() || targetFile.length() == 0L) {
            throw IOException("Downloaded APK file is empty.")
        }
        targetFile
    }

    fun launchApkInstaller(apkFile: File) {
        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            apkFile
        )
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }
}
