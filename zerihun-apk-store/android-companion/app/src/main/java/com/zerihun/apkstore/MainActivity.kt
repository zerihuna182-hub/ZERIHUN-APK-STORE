package com.zerihun.apkstore

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.zerihun.apkstore.ui.screens.AppDetailScreen
import com.zerihun.apkstore.ui.screens.HomeCatalogScreen
import com.zerihun.apkstore.ui.screens.SupportScreen
import com.zerihun.apkstore.ui.theme.ZerihunApkStoreTheme
import com.zerihun.apkstore.ui.viewmodel.StoreViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            ZerihunApkStoreTheme {
                val navController = rememberNavController()
                val viewModel: StoreViewModel = viewModel()

                val apps by viewModel.apps.collectAsState()
                val isLoading by viewModel.isLoading.collectAsState()
                val errorMessage by viewModel.errorMessage.collectAsState()
                val searchQuery by viewModel.searchQuery.collectAsState()
                val selectedCategory by viewModel.selectedCategory.collectAsState()
                val selectedApp by viewModel.selectedApp.collectAsState()
                val reviews by viewModel.reviews.collectAsState()
                val downloadState by viewModel.downloadState.collectAsState()

                NavHost(
                    navController = navController,
                    startDestination = "catalog",
                ) {
                    composable("catalog") {
                        HomeCatalogScreen(
                            apps = apps,
                            isLoading = isLoading,
                            errorMessage = errorMessage,
                            searchQuery = searchQuery,
                            selectedCategory = selectedCategory,
                            onSearchChange = viewModel::updateSearch,
                            onCategorySelect = viewModel::selectCategory,
                            onAppClick = { app ->
                                viewModel.openAppDetail(app.id)
                                navController.navigate("detail/${app.id}")
                            },
                            onRefresh = viewModel::loadCatalog,
                            onOpenSupport = {
                                navController.navigate("support")
                            },
                        )
                    }

                    composable(
                        route = "detail/{appId}",
                        arguments = listOf(navArgument("appId") { type = NavType.StringType }),
                    ) {
                        AppDetailScreen(
                            app = selectedApp,
                            reviews = reviews,
                            downloadState = downloadState,
                            onBack = { navController.popBackStack() },
                            onDownloadClick = viewModel::downloadAndInstall,
                            onSubmitReview = viewModel::submitReview,
                        )
                    }

                    composable("support") {
                        SupportScreen(
                            onBack = { navController.popBackStack() },
                        )
                    }
                }
            }
        }
    }
}
