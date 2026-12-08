package com.zerihun.apkstore.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

val ForestCanvas = Color(0xFF06110C)
val ForestSurface = Color(0xFF0A1B13)
val ForestSurfaceAlt = Color(0xFF143022)
val GoldAccent = Color(0xFFD4AF37)
val GoldAccentLight = Color(0xFFE2C15A)
val IvoryText = Color(0xFFF6F4EE)
val SageSecondary = Color(0xFFA8BDB1)
val SageMuted = Color(0xFF7F988A)
val HairlineBorder = Color(0x38D4AF37)
val ErrorCrimson = Color(0xFFEF4444)

private val ZerihunDarkColorScheme = darkColorScheme(
    primary = GoldAccent,
    onPrimary = ForestCanvas,
    primaryContainer = ForestSurfaceAlt,
    onPrimaryContainer = GoldAccentLight,
    secondary = SageSecondary,
    onSecondary = ForestCanvas,
    background = ForestCanvas,
    onBackground = IvoryText,
    surface = ForestSurface,
    onSurface = IvoryText,
    surfaceVariant = ForestSurfaceAlt,
    onSurfaceVariant = SageSecondary,
    outline = HairlineBorder,
    error = ErrorCrimson,
    onError = IvoryText,
)

private val ZerihunTypography = Typography(
    headlineMedium = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Bold,
        fontSize = 26.sp,
        lineHeight = 32.sp,
        color = IvoryText,
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Bold,
        fontSize = 20.sp,
        lineHeight = 26.sp,
        color = IvoryText,
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp,
        color = IvoryText,
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        color = SageSecondary,
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp,
        color = SageMuted,
    ),
)

@Composable
fun ZerihunApkStoreTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = ZerihunDarkColorScheme,
        typography = ZerihunTypography,
        content = content,
    )
}
