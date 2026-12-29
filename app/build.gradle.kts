plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "com.unopowerhouse.game"
    compileSdk = 35
    kotlinOptions { jvmTarget = "1.8" }
    defaultConfig {
        applicationId = "com.unopowerhouse.game"
        minSdk = 23
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }
}
