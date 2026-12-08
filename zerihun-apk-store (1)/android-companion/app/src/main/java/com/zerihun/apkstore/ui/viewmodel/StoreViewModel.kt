package com.zerihun.apkstore.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.zerihun.apkstore.data.download.ApkDownloadManager
import com.zerihun.apkstore.data.download.DownloadState
import com.zerihun.apkstore.data.model.AppItem
import com.zerihun.apkstore.data.model.ReviewItem
import com.zerihun.apkstore.data.remote.StoreApiService
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class StoreViewModel(application: Application) : AndroidViewModel(application) {
    private val apiService = StoreApiService()
    private val downloadManager = ApkDownloadManager(application, apiService)

    private val _apps = MutableStateFlow<List<AppItem>>(emptyList())
    val apps: StateFlow<List<AppItem>> = _apps.asStateFlow()

    private val _isLoading = MutableStateFlow(true)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    private val _errorMessage = MutableStateFlow<String?>(null)
    val errorMessage: StateFlow<String?> = _errorMessage.asStateFlow()

    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    private val _selectedCategory = MutableStateFlow("All")
    val selectedCategory: StateFlow<String> = _selectedCategory.asStateFlow()

    private val _selectedApp = MutableStateFlow<AppItem?>(null)
    val selectedApp: StateFlow<AppItem?> = _selectedApp.asStateFlow()

    private val _reviews = MutableStateFlow<List<ReviewItem>>(emptyList())
    val reviews: StateFlow<List<ReviewItem>> = _reviews.asStateFlow()

    private val _downloadState = MutableStateFlow<DownloadState>(DownloadState.Idle)
    val downloadState: StateFlow<DownloadState> = _downloadState.asStateFlow()

    init {
        loadCatalog()
    }

    fun loadCatalog() {
        viewModelScope.launch {
            _isLoading.value = true
            _errorMessage.value = null
            try {
                _apps.value = apiService.fetchApps()
            } catch (e: Exception) {
                _errorMessage.value = e.message ?: "Unable to connect to store server."
            } finally {
                _isLoading.value = false
            }
        }
    }

    fun updateSearch(query: String) {
        _searchQuery.value = query
    }

    fun selectCategory(category: String) {
        _selectedCategory.value = category
    }

    fun openAppDetail(appId: String) {
        _downloadState.value = DownloadState.Idle
        _selectedApp.value = _apps.value.find { it.id == appId }
        viewModelScope.launch {
            try {
                val fresh = apiService.fetchAppDetail(appId)
                _selectedApp.value = fresh
                _reviews.value = apiService.fetchReviews(appId)
            } catch (e: Exception) {
                if (_selectedApp.value == null) {
                    _errorMessage.value = e.message
                }
            }
        }
    }

    fun downloadAndInstall(app: AppItem) {
        viewModelScope.launch {
            _downloadState.value = DownloadState.Downloading(0)
            try {
                val file = downloadManager.downloadAndPrepareApk(app) { pct ->
                    _downloadState.value = DownloadState.Downloading(pct)
                }
                _downloadState.value = DownloadState.Completed(file)
                downloadManager.launchApkInstaller(file)
                // Refresh detail to reflect incremented download count
                runCatching {
                    _selectedApp.value = apiService.fetchAppDetail(app.id)
                    _apps.value = apiService.fetchApps()
                }
            } catch (e: Exception) {
                _downloadState.value = DownloadState.Failed(
                    e.message ?: "APK download failed. Please check your connection."
                )
            }
        }
    }

    fun submitReview(appId: String, author: String, rating: Int, title: String, comment: String) {
        viewModelScope.launch {
            try {
                apiService.submitReview(appId, author, rating, title, comment)
                _selectedApp.value = apiService.fetchAppDetail(appId)
                _reviews.value = apiService.fetchReviews(appId)
            } catch (_: Exception) {
                // Handled gracefully
            }
        }
    }
}
