#if UNITY_EDITOR
using System;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace WildlandSurvival.Editor
{
    public static class WildlandAndroidBuild
    {
        public static void Build()
        {
            try
            {
                WildlandStarterSceneGenerator.CreateStarterScene();
                AssetDatabase.SaveAssets();
                AssetDatabase.Refresh();

                var scenes = EditorBuildSettings.scenes
                    .Where(scene => scene.enabled)
                    .Select(scene => scene.path)
                    .ToArray();

                if (scenes.Length == 0)
                    throw new InvalidOperationException("No enabled scenes were generated for the Android build.");

                PlayerSettings.companyName = "Wildland Survival";
                PlayerSettings.productName = "WILDLAND SURVIVAL";
                PlayerSettings.bundleVersion = "0.1.0";
                PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.Android, "com.wildlandsurvival.game");
                PlayerSettings.Android.bundleVersionCode = 1;
                PlayerSettings.Android.minSdkVersion = Android最低ApiLevel();
                PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
                PlayerSettings.SetScriptingBackend(NamedBuildTarget.Android, ScriptingImplementation.IL2CPP);
                EditorUserBuildSettings.buildAppBundle = false;

                var output = Path.GetFullPath(Path.Combine("build", "Android", "WILDLAND-SURVIVAL.apk"));
                Directory.CreateDirectory(Path.GetDirectoryName(output));

                var options = new BuildPlayerOptions
                {
                    scenes = scenes,
                    locationPathName = output,
                    target = BuildTarget.Android,
                    options = BuildOptions.None
                };

                BuildReport report = BuildPipeline.BuildPlayer(options);
                if (report.summary.result != BuildResult.Succeeded)
                {
                    Debug.LogError("WILDLAND SURVIVAL Android build failed: " + report.summary.result);
                    EditorApplication.Exit(1);
                    return;
                }

                Debug.Log("WILDLAND SURVIVAL APK created: " + output +
                          " (" + report.summary.totalSize + " bytes)");
            }
            catch (Exception exception)
            {
                Debug.LogException(exception);
                EditorApplication.Exit(1);
            }
        }

        private static Android最低ApiLevel Android最低ApiLevel()
        {
            return Android最低ApiLevel.AndroidApiLevel23;
        }
    }
}
#endif
