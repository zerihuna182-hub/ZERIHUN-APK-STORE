package com.zerihun.apkstore.data.model

data class VersionHistoryItem(
    val version: String,
    val releaseNotes: String,
    val fileSize: Long,
    val updatedAt: String,
)

data class AppItem(
    val id: String,
    val slug: String,
    val name: String,
    val packageName: String,
    val version: String,
    val category: String,
    val summary: String,
    val description: String,
    val developer: String,
    val developerSlug: String,
    val minAndroid: String,
    val featured: Boolean,
    val releaseNotes: String,
    val fileName: String,
    val fileSize: Long,
    val sha256: String,
    val iconUrl: String,
    val screenshots: List<String>,
    val ratingAverage: Double,
    val ratingCount: Int,
    val versionHistory: List<VersionHistoryItem>,
    val downloads: Long,
    val updatedAt: String,
)

data class ReviewItem(
    val id: String,
    val authorName: String,
    val rating: Int,
    val title: String,
    val comment: String,
    val createdAt: String,
)
