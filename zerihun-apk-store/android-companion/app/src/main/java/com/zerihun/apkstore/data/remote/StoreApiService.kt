package com.zerihun.apkstore.data.remote

import com.zerihun.apkstore.BuildConfig
import com.zerihun.apkstore.data.model.AppItem
import com.zerihun.apkstore.data.model.ReviewItem
import com.zerihun.apkstore.data.model.VersionHistoryItem
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.util.concurrent.TimeUnit

class StoreApiService {
    private val baseUrl: String = BuildConfig.API_BASE_URL.trimEnd('/')

    init {
        require(baseUrl.startsWith("https://")) {
            "API_BASE_URL must use HTTPS in production."
        }
    }

    val httpClient: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .build()

    fun resolveUrl(pathOrUrl: String): String {
        if (pathOrUrl.startsWith("https://")) return pathOrUrl
        val clean = if (pathOrUrl.startsWith("/")) pathOrUrl else "/$pathOrUrl"
        return "$baseUrl$clean"
    }

    suspend fun fetchApps(query: String = "", category: String = "All"): List<AppItem> =
        withContext(Dispatchers.IO) {
            val urlBuilder = StringBuilder("$baseUrl/api/apps")
            val params = mutableListOf<String>()
            if (query.isNotBlank()) params.add("q=${java.net.URLEncoder.encode(query.trim(), "UTF-8")}")
            if (category != "All") params.add("category=${java.net.URLEncoder.encode(category, "UTF-8")}")
            if (params.isNotEmpty()) {
                urlBuilder.append("?").append(params.joinToString("&"))
            }

            val req = Request.Builder().url(urlBuilder.toString()).get().build()
            httpClient.newCall(req).execute().use { res ->
                val body = res.body?.string() ?: throw IOException("Empty server response.")
                if (!res.isSuccessful) {
                    throw IOException(extractError(body, "Unable to load applications (${res.code})."))
                }
                val json = JSONObject(body)
                val arr = json.optJSONArray("apps") ?: JSONArray()
                buildList {
                    for (i in 0 until arr.length()) {
                        add(parseApp(arr.getJSONObject(i)))
                    }
                }
            }
        }

    suspend fun fetchAppDetail(id: String): AppItem = withContext(Dispatchers.IO) {
        val req = Request.Builder().url("$baseUrl/api/apps/$id").get().build()
        httpClient.newCall(req).execute().use { res ->
            val body = res.body?.string() ?: throw IOException("Empty response.")
            if (!res.isSuccessful) {
                throw IOException(extractError(body, "Application not found (${res.code})."))
            }
            parseApp(JSONObject(body).getJSONObject("app"))
        }
    }

    suspend fun fetchReviews(appId: String): List<ReviewItem> = withContext(Dispatchers.IO) {
        val req = Request.Builder().url("$baseUrl/api/apps/$appId/reviews").get().build()
        httpClient.newCall(req).execute().use { res ->
            val body = res.body?.string() ?: throw IOException("Empty response.")
            if (!res.isSuccessful) return@withContext emptyList()
            val arr = JSONObject(body).optJSONArray("reviews") ?: JSONArray()
            buildList {
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    add(
                        ReviewItem(
                            id = o.optString("id"),
                            authorName = o.optString("authorName"),
                            rating = o.optInt("rating", 5),
                            title = o.optString("title"),
                            comment = o.optString("comment"),
                            createdAt = o.optString("createdAt"),
                        )
                    )
                }
            }
        }
    }

    suspend fun submitReview(
        appId: String,
        authorName: String,
        rating: Int,
        title: String,
        comment: String,
    ) = withContext(Dispatchers.IO) {
        val payload = JSONObject().apply {
            put("authorName", authorName)
            put("rating", rating)
            put("title", title)
            put("comment", comment)
        }
        val req = Request.Builder()
            .url("$baseUrl/api/apps/$appId/reviews")
            .addHeader("X-Requested-With", "XMLHttpRequest")
            .post(payload.toString().toRequestBody("application/json; charset=utf-8".toMediaType()))
            .build()

        httpClient.newCall(req).execute().use { res ->
            val body = res.body?.string() ?: ""
            if (!res.isSuccessful) {
                throw IOException(extractError(body, "Failed to post review."))
            }
        }
    }

    private fun parseApp(obj: JSONObject): AppItem {
        val shotsJson = obj.optJSONArray("screenshots") ?: JSONArray()
        val screenshots = buildList {
            for (i in 0 until shotsJson.length()) {
                add(resolveUrl(shotsJson.getString(i)))
            }
        }
        val histJson = obj.optJSONArray("versionHistory") ?: JSONArray()
        val history = buildList {
            for (i in 0 until histJson.length()) {
                val h = histJson.getJSONObject(i)
                add(
                    VersionHistoryItem(
                        version = h.optString("version"),
                        releaseNotes = h.optString("releaseNotes"),
                        fileSize = h.optLong("fileSize"),
                        updatedAt = h.optString("updatedAt"),
                    )
                )
            }
        }
        return AppItem(
            id = obj.optString("id"),
            slug = obj.optString("slug"),
            name = obj.optString("name"),
            packageName = obj.optString("packageName"),
            version = obj.optString("version"),
            category = obj.optString("category"),
            summary = obj.optString("summary"),
            description = obj.optString("description"),
            developer = obj.optString("developer"),
            developerSlug = obj.optString("developerSlug"),
            minAndroid = obj.optString("minAndroid"),
            featured = obj.optBoolean("featured", false),
            releaseNotes = obj.optString("releaseNotes"),
            fileName = obj.optString("fileName"),
            fileSize = obj.optLong("fileSize"),
            sha256 = obj.optString("sha256"),
            iconUrl = resolveUrl(obj.optString("iconUrl")),
            screenshots = screenshots,
            ratingAverage = obj.optDouble("ratingAverage", 0.0),
            ratingCount = obj.optInt("ratingCount", 0),
            versionHistory = history,
            downloads = obj.optLong("downloads", 0L),
            updatedAt = obj.optString("updatedAt"),
        )
    }

    private fun extractError(body: String, fallback: String): String {
        return try {
            val msg = JSONObject(body).optString("error")
            if (msg.isNotBlank()) msg else fallback
        } catch (_: Exception) {
            fallback
        }
    }
}
