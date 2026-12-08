package com.zerihun.apkstore.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.zerihun.apkstore.BuildConfig
import com.zerihun.apkstore.ui.theme.ForestCanvas
import com.zerihun.apkstore.ui.theme.ForestSurface
import com.zerihun.apkstore.ui.theme.GoldAccent
import com.zerihun.apkstore.ui.theme.HairlineBorder
import com.zerihun.apkstore.ui.theme.IvoryText
import com.zerihun.apkstore.ui.theme.SageMuted
import com.zerihun.apkstore.ui.theme.SageSecondary

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SupportScreen(onBack: () -> Unit) {
    val context = LocalContext.current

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
                    Text("Support & Connection", style = MaterialTheme.typography.titleLarge)
                },
            )
        },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Card(
                colors = CardDefaults.cardColors(containerColor = ForestSurface),
                border = BorderStroke(1.dp, HairlineBorder),
                shape = RoundedCornerShape(12.dp),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "OFFICIAL TELEGRAM DESK",
                        style = MaterialTheme.typography.labelMedium,
                        color = GoldAccent,
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Contact ZERIHUN APK STORE moderators for broken builds, update alerts, or developer verification.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = IvoryText,
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    Button(
                        onClick = {
                            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(BuildConfig.TELEGRAM_SUPPORT_URL))
                            context.startActivity(intent)
                        },
                        modifier = Modifier.fillMaxWidth(),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = GoldAccent,
                            contentColor = ForestCanvas,
                        ),
                        shape = RoundedCornerShape(8.dp),
                    ) {
                        Text("Open @zerihunapkstore on Telegram", fontWeight = FontWeight.Bold)
                        Spacer(modifier = Modifier.padding(4.dp))
                        Icon(Icons.AutoMirrored.Rounded.OpenInNew, contentDescription = null)
                    }
                }
            }

            Card(
                colors = CardDefaults.cardColors(containerColor = ForestSurface),
                border = BorderStroke(1.dp, HairlineBorder),
                shape = RoundedCornerShape(12.dp),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "INSTALLING DOWNLOADED APKS",
                        style = MaterialTheme.typography.labelMedium,
                        color = GoldAccent,
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "1. Tap Download APK on any verified app card.\n" +
                            "2. When prompted by Android, enable \"Allow from this source\" for ZERIHUN APK STORE.\n" +
                            "3. Compare SHA-256 digests shown in the integrity section before installing.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = SageSecondary,
                    )
                }
            }

            Card(
                colors = CardDefaults.cardColors(containerColor = ForestSurface),
                border = BorderStroke(1.dp, HairlineBorder),
                shape = RoundedCornerShape(12.dp),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "HTTPS BACKEND CONFIGURATION",
                        style = MaterialTheme.typography.labelMedium,
                        color = GoldAccent,
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "Endpoint: ${BuildConfig.API_BASE_URL}",
                        style = MaterialTheme.typography.labelMedium,
                        color = IvoryText,
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Package ID: ${BuildConfig.APPLICATION_ID} • v${BuildConfig.VERSION_NAME}",
                        style = MaterialTheme.typography.labelMedium,
                        color = SageMuted,
                    )
                }
            }
        }
    }
}
