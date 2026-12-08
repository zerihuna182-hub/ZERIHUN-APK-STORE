package com.zerihun.apkstore.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.RateReview
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.zerihun.apkstore.data.download.DownloadState
import com.zerihun.apkstore.data.model.AppItem
import com.zerihun.apkstore.data.model.ReviewItem
import com.zerihun.apkstore.ui.theme.ErrorCrimson
import com.zerihun.apkstore.ui.theme.ForestCanvas
import com.zerihun.apkstore.ui.theme.ForestSurface
import com.zerihun.apkstore.ui.theme.ForestSurfaceAlt
import com.zerihun.apkstore.ui.theme.GoldAccent
import com.zerihun.apkstore.ui.theme.GoldAccentLight
import com.zerihun.apkstore.ui.theme.HairlineBorder
import com.zerihun.apkstore.ui.theme.IvoryText
import com.zerihun.apkstore.ui.theme.SageMuted
import com.zerihun.apkstore.ui.theme.SageSecondary
import kotlin.math.roundToInt

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AppDetailScreen(
    app: AppItem?,
    reviews: List<ReviewItem>,
    downloadState: DownloadState,
    onBack: () -> Unit,
    onDownloadClick: (AppItem) -> Unit,
    onSubmitReview: (appId: String, author: String, rating: Int, title: String, comment: String) -> Unit,
) {
    var showReviewDialog by remember { mutableStateOf(false) }

    Scaffold(
        containerColor = ForestCanvas,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = ForestSurface,
                    titleContentColor = IvoryText,
                ),
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                            contentDescription = "Navigate back",
                            tint = GoldAccent,
                        )
                    }
                },
                title = {
                    Text(
                        text = app?.name ?: "Application Details",
                        style = MaterialTheme.typography.titleLarge,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                },
            )
        },
    ) { innerPadding ->
        if (app == null) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding),
                contentAlignment = Alignment.Center,
            ) {
                CircularProgressIndicator(color = GoldAccent)
            }
            return@Scaffold
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = ForestSurface),
                    border = BorderStroke(1.dp, HairlineBorder),
                    shape = RoundedCornerShape(12.dp),
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            AsyncImage(
                                model = app.iconUrl,
                                contentDescription = app.name,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier
                                    .size(72.dp)
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(ForestSurfaceAlt),
                            )
                            Spacer(modifier = Modifier.width(14.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = app.name,
                                    style = MaterialTheme.typography.headlineMedium,
                                )
                                Text(
                                    text = app.developer,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = GoldAccent,
                                )
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(
                                    text = "${app.category} • Android ${app.minAndroid}+",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = SageMuted,
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(16.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            StatBlock("VERSION", "v${app.version}")
                            StatBlock("SIZE", formatBytes(app.fileSize))
                            StatBlock("DOWNLOADS", "${app.downloads}")
                            StatBlock(
                                "RATING",
                                if (app.ratingCount > 0) String.format("%.1f★", app.ratingAverage) else "N/A",
                            )
                        }

                        Spacer(modifier = Modifier.height(16.dp))

                        when (downloadState) {
                            is DownloadState.Downloading -> {
                                Column {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                    ) {
                                        Text(
                                            text = "Downloading APK...",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = IvoryText,
                                        )
                                        Text(
                                            text = "${downloadState.progressPercent}%",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = GoldAccent,
                                        )
                                    }
                                    Spacer(modifier = Modifier.height(8.dp))
                                    LinearProgressIndicator(
                                        progress = { downloadState.progressPercent / 100f },
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(8.dp)
                                            .clip(RoundedCornerShape(4.dp)),
                                        color = GoldAccent,
                                        trackColor = ForestSurfaceAlt,
                                    )
                                }
                            }

                            is DownloadState.Failed -> {
                                Column {
                                    Surface(
                                        color = ErrorCrimson.copy(alpha = 0.14f),
                                        border = BorderStroke(1.dp, ErrorCrimson.copy(alpha = 0.5f)),
                                        shape = RoundedCornerShape(8.dp),
                                        modifier = Modifier.fillMaxWidth(),
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(12.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                        ) {
                                            Icon(
                                                imageVector = Icons.Rounded.ErrorOutline,
                                                contentDescription = null,
                                                tint = ErrorCrimson,
                                            )
                                            Spacer(modifier = Modifier.width(8.dp))
                                            Text(
                                                text = downloadState.message,
                                                style = MaterialTheme.typography.bodyMedium,
                                                color = IvoryText,
                                            )
                                        }
                                    }
                                    Spacer(modifier = Modifier.height(10.dp))
                                    Button(
                                        onClick = { onDownloadClick(app) },
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(48.dp),
                                        colors = ButtonDefaults.buttonColors(
                                            containerColor = GoldAccent,
                                            contentColor = ForestCanvas,
                                        ),
                                        shape = RoundedCornerShape(8.dp),
                                    ) {
                                        Icon(Icons.Rounded.Download, contentDescription = null)
                                        Spacer(modifier = Modifier.width(8.dp))
                                        Text("Retry Download (${formatBytes(app.fileSize)})", fontWeight = FontWeight.Bold)
                                    }
                                }
                            }

                            is DownloadState.Completed, DownloadState.Idle -> {
                                Button(
                                    onClick = { onDownloadClick(app) },
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(48.dp),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = GoldAccent,
                                        contentColor = ForestCanvas,
                                    ),
                                    shape = RoundedCornerShape(8.dp),
                                ) {
                                    Icon(Icons.Rounded.Download, contentDescription = null)
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        text = if (downloadState is DownloadState.Completed) {
                                            "Install / Download Again"
                                        } else {
                                            "Download APK (${formatBytes(app.fileSize)})"
                                        },
                                        fontWeight = FontWeight.Bold,
                                    )
                                }
                            }
                        }
                    }
                }
            }

            if (app.screenshots.isNotEmpty()) {
                item {
                    Column {
                        Text(
                            text = "SCREENSHOTS",
                            style = MaterialTheme.typography.labelMedium,
                            color = GoldAccent,
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            items(app.screenshots) { shotUrl ->
                                AsyncImage(
                                    model = shotUrl,
                                    contentDescription = "${app.name} screenshot",
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier
                                        .width(240.dp)
                                        .height(150.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(ForestSurface),
                                )
                            }
                        }
                    }
                }
            }

            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = ForestSurface),
                    border = BorderStroke(1.dp, HairlineBorder),
                    shape = RoundedCornerShape(12.dp),
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            text = "ABOUT THIS APPLICATION",
                            style = MaterialTheme.typography.labelMedium,
                            color = GoldAccent,
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = app.description,
                            style = MaterialTheme.typography.bodyMedium,
                            color = IvoryText,
                        )
                        if (app.releaseNotes.isNotBlank()) {
                            Spacer(modifier = Modifier.height(14.dp))
                            Text(
                                text = "RELEASE NOTES (v${app.version})",
                                style = MaterialTheme.typography.labelMedium,
                                color = GoldAccent,
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = app.releaseNotes,
                                style = MaterialTheme.typography.bodyMedium,
                            )
                        }
                    }
                }
            }

            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = ForestSurface),
                    border = BorderStroke(1.dp, HairlineBorder),
                    shape = RoundedCornerShape(12.dp),
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Rounded.Shield,
                                contentDescription = null,
                                tint = GoldAccent,
                                modifier = Modifier.size(18.dp),
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "PACKAGE INTEGRITY & METADATA",
                                style = MaterialTheme.typography.labelMedium,
                                color = GoldAccent,
                            )
                        }
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(
                            text = "Package ID: ${app.packageName}",
                            style = MaterialTheme.typography.labelMedium,
                            color = IvoryText,
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "APK File: ${app.fileName}",
                            style = MaterialTheme.typography.labelMedium,
                            color = SageSecondary,
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "SHA-256: ${app.sha256}",
                            style = MaterialTheme.typography.labelMedium,
                            color = SageMuted,
                        )
                    }
                }
            }

            if (app.versionHistory.isNotEmpty()) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = ForestSurface),
                        border = BorderStroke(1.dp, HairlineBorder),
                        shape = RoundedCornerShape(12.dp),
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Text(
                                text = "VERSION HISTORY",
                                style = MaterialTheme.typography.labelMedium,
                                color = GoldAccent,
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            app.versionHistory.take(4).forEach { entry ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 4.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    Text(
                                        text = "v${entry.version}",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = GoldAccentLight,
                                    )
                                    Text(
                                        text = formatBytes(entry.fileSize),
                                        style = MaterialTheme.typography.labelMedium,
                                        color = SageSecondary,
                                    )
                                }
                                if (entry.releaseNotes.isNotBlank()) {
                                    Text(
                                        text = entry.releaseNotes,
                                        style = MaterialTheme.typography.bodyMedium,
                                    )
                                }
                                Spacer(modifier = Modifier.height(6.dp))
                            }
                        }
                    }
                }
            }

            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "USER REVIEWS (${reviews.size})",
                        style = MaterialTheme.typography.labelMedium,
                        color = GoldAccent,
                    )
                    OutlinedButton(
                        onClick = { showReviewDialog = true },
                        border = BorderStroke(1.dp, GoldAccent),
                        shape = RoundedCornerShape(8.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.RateReview,
                            contentDescription = null,
                            tint = GoldAccent,
                            modifier = Modifier.size(16.dp),
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Write Review", color = GoldAccent)
                    }
                }
            }

            if (reviews.isEmpty()) {
                item {
                    Surface(
                        color = ForestSurface,
                        border = BorderStroke(1.dp, HairlineBorder),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            text = "No user reviews yet. Be the first to rate this APK.",
                            style = MaterialTheme.typography.bodyMedium,
                            modifier = Modifier.padding(16.dp),
                        )
                    }
                }
            } else {
                items(reviews, key = { it.id }) { review ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = ForestSurface),
                        border = BorderStroke(1.dp, HairlineBorder),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    text = review.authorName,
                                    style = MaterialTheme.typography.titleMedium,
                                )
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        imageVector = Icons.Rounded.Star,
                                        contentDescription = null,
                                        tint = GoldAccent,
                                        modifier = Modifier.size(15.dp),
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = "${review.rating}/5",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = GoldAccent,
                                    )
                                }
                            }
                            if (review.title.isNotBlank()) {
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(
                                    text = review.title,
                                    style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = FontWeight.SemiBold,
                                    color = IvoryText,
                                )
                            }
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = review.comment,
                                style = MaterialTheme.typography.bodyMedium,
                            )
                        }
                    }
                }
            }
        }
    }

    if (showReviewDialog && app != null) {
        ReviewSubmissionDialog(
            onDismiss = { showReviewDialog = false },
            onSubmit = { author, rating, title, comment ->
                onSubmitReview(app.id, author, rating, title, comment)
                showReviewDialog = false
            },
        )
    }
}

@Composable
private fun StatBlock(label: String, value: String) {
    Column {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = SageMuted,
        )
        Spacer(modifier = Modifier.height(2.dp))
        Text(
            text = value,
            style = MaterialTheme.typography.titleMedium,
            color = IvoryText,
        )
    }
}

@Composable
private fun ReviewSubmissionDialog(
    onDismiss: () -> Unit,
    onSubmit: (author: String, rating: Int, title: String, comment: String) -> Unit,
) {
    var author by remember { mutableStateOf("") }
    var title by remember { mutableStateOf("") }
    var comment by remember { mutableStateOf("") }
    var rating by remember { mutableFloatStateOf(5f) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = ForestSurface,
        titleContentColor = IvoryText,
        title = { Text("Rate & Review APK", style = MaterialTheme.typography.titleLarge) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "Rating: ${rating.roundToInt()} / 5 Stars",
                    style = MaterialTheme.typography.labelMedium,
                    color = GoldAccent,
                )
                Slider(
                    value = rating,
                    onValueChange = { rating = it },
                    valueRange = 1f..5f,
                    steps = 3,
                    colors = SliderDefaults.colors(
                        thumbColor = GoldAccent,
                        activeTrackColor = GoldAccent,
                        inactiveTrackColor = ForestSurfaceAlt,
                    ),
                )
                OutlinedTextField(
                    value = author,
                    onValueChange = { author = it },
                    label = { Text("Your Name") },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = GoldAccent,
                        unfocusedBorderColor = HairlineBorder,
                        focusedTextColor = IvoryText,
                        unfocusedTextColor = IvoryText,
                    ),
                )
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Headline (optional)") },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = GoldAccent,
                        unfocusedBorderColor = HairlineBorder,
                        focusedTextColor = IvoryText,
                        unfocusedTextColor = IvoryText,
                    ),
                )
                OutlinedTextField(
                    value = comment,
                    onValueChange = { comment = it },
                    label = { Text("Your Review") },
                    minLines = 3,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = GoldAccent,
                        unfocusedBorderColor = HairlineBorder,
                        focusedTextColor = IvoryText,
                        unfocusedTextColor = IvoryText,
                    ),
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (author.isNotBlank() && comment.isNotBlank()) {
                        onSubmit(author.trim(), rating.roundToInt(), title.trim(), comment.trim())
                    }
                },
                enabled = author.isNotBlank() && comment.isNotBlank(),
                colors = ButtonDefaults.buttonColors(
                    containerColor = GoldAccent,
                    contentColor = ForestCanvas,
                ),
            ) {
                Text("Submit Review", fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel", color = SageSecondary)
            }
        },
    )
}
