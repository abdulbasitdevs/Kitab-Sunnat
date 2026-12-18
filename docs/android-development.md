# Kitab-Sunnat Android Development

## Development Environment

- Windows 10
- Expo SDK 58
- React Native and TypeScript
- Kotlin 2.2.10
- Gradle 9.4.1
- JDK 17 for Android builds
- JDK 21 for native prayer calculation tests
- Android SDK 37
- Minimum Android SDK 24
- Target Android SDK 36
- Android NDK 27.1.12297006
- CMake 3.22.1
- Ninja 1.12.1

## Windows Configuration

Windows Long Path Support must be enabled.

Registry:
HKLM\SYSTEM\CurrentControlSet\Control\FileSystem

LongPathsEnabled = 1

Enable repository-specific Git long paths:

git config --local core.longpaths true

## Local Android SDK

Current development machine:

D:\Android\Sdk

## Java Configuration

Keep JDK 17 as the default JAVA_HOME.

JDK 21 is required for native prayer calculation unit tests.

Current JDK 21 location:

D:\Android\Java\jdk-21.0.13.1+2

Update this path when using another computer.

## Ninja Compatibility

The SDK-provided Ninja 1.10.2 caused Windows
long-path compilation errors.

Ninja 1.12.1 successfully resolved the observed
Reanimated compilation error after enabling long paths.

Configured executable:

D:\Android\Sdk\cmake\3.22.1\bin\ninja.exe

Original executable backup:

ninja-1.10.2.exe

SDK updates may overwrite the replacement executable.
Verify the Ninja version after SDK updates.

## Native Android Project Generation

From project root:

npx expo prebuild --platform android --no-install

The root android directory is generated and Git ignored.

Permanent native source code:

modules/prayer-alarm/

Permanent Expo configuration:

plugins/withPrayerAlarmAndroid.js

## TypeScript Prayer Tests

npm run test:prayer

Verified result:
29 passed, 0 failed.

## Generate Calculation Test Fixtures

node tests/generate-prayer-calculation-cases.mjs

## Native Prayer Calculation Tests

From the android directory:

gradlew.bat :prayer-alarm:testDebugUnitTest --tests "expo.modules.prayeralarm.PrayerAlarmCalculatorTest" "-Porg.gradle.java.installations.paths=D:/Android/Java/jdk-21.0.13.1+2" --console=plain --max-workers=2

Verified result:

- Daily cases: 200
- Prayer comparisons: 1000
- Exact matches: 1000
- Mismatches: 0
- Maximum difference: 0ms

JavaScript and Kotlin use the same
Middle of the Night high-latitude rule.

## Build Android Debug APK

From the android directory:

gradlew.bat :app:assembleDebug --console=plain --max-workers=2

Generated APK:

android/app/build/outputs/apk/debug/app-debug.apk

First successful build:
2026-12-09

APK size:
267.54 MiB

## Daily Development Terminals

CMD 1: Expo development server
CMD 2: TypeScript watcher
CMD 3: Development and Android build commands

## Native Alarm Status

- Native Kotlin compilation: Passed
- Calculation parity tests: Passed
- TypeScript regression tests: Passed
- Native synchronization: Enabled
- APK manifest verification: Passed
- Physical Android installation: Pending
- Actual alarm ringing: Pending
- Background execution testing: Pending
- Device restart recovery testing: Pending
- Independent prayer time validation: Pending

## Important Rules

Do not commit generated Android build files,
Gradle caches, CMake caches or APK files.

Preserve the native module source and Expo config plugin.

Snooze functionality has been removed.

Do not reintroduce Snooze functionality.

## Android Installation Readiness

- ADB version: 37.0.3
- ADB server: 127.0.0.1:5037
- Metro server: Port 8081
- Metro localhost response: Passed
- Metro LAN response: Passed
- Last verified local IP: 192.168.100.144
- APK Signature Scheme v2: Verified
- Native module autolinking: Verified
- Windows Firewall: No additional access granted

Computer-side preparation is complete.

Physical mobile installation, mobile-to-Metro connectivity
and native alarm execution testing remain pending.

Resume from Step 46.21.19 when an Android device is available.
