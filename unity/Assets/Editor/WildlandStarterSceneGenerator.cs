#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using WildlandSurvival.Player;

namespace WildlandSurvival.Editor
{
    public static class WildlandStarterSceneGenerator
    {
        private const string SceneFolder = "Assets/Scenes";
        private const string ScenePath = SceneFolder + "/WildlandPrototype.unity";

        [MenuItem("Wildland Survival/Create Starter Scene")]
        public static void CreateStarterScene()
        {
            if (!Directory.Exists(SceneFolder)) Directory.CreateDirectory(SceneFolder);
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.42f, 0.52f, 0.62f);
            RenderSettings.ambientEquatorColor = new Color(0.30f, 0.34f, 0.30f);
            RenderSettings.ambientGroundColor = new Color(0.12f, 0.14f, 0.12f);

            GameObject sun = new GameObject("Sun - Outdoor Lighting");
            Light sunLight = sun.AddComponent<Light>();
            sunLight.type = LightType.Directional;
            sunLight.intensity = 1.15f;
            sunLight.color = new Color(1f, 0.91f, 0.78f);
            sun.transform.rotation = Quaternion.Euler(42f, -32f, 0f);

            GameObject ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
            ground.name = "Prototype Ground";
            ground.transform.localScale = new Vector3(20f, 1f, 20f);
            ground.GetComponent<Renderer>().sharedMaterial = MakeMaterial("Ground - temporary", new Color(0.20f, 0.29f, 0.18f));

            GameObject player = new GameObject("Player");
            player.transform.position = new Vector3(0f, 1.1f, 0f);
            CharacterController controller = player.AddComponent<CharacterController>();
            controller.height = 1.8f;
            controller.radius = 0.32f;
            controller.center = new Vector3(0f, 0f, 0f);
            player.AddComponent<SurvivalPlayerController>();

            GameObject cameraObject = new GameObject("Player Camera");
            cameraObject.tag = "MainCamera";
            cameraObject.transform.SetParent(player.transform, false);
            cameraObject.transform.localPosition = new Vector3(0f, 0.65f, 0f);
            Camera camera = cameraObject.AddComponent<Camera>();
            camera.fieldOfView = 75f;
            camera.nearClipPlane = 0.05f;
            cameraObject.AddComponent<AudioListener>();

            GameObject marker = GameObject.CreatePrimitive(PrimitiveType.Cube);
            marker.name = "Distant Test Landmark";
            marker.transform.position = new Vector3(0f, 1f, 12f);
            marker.transform.localScale = new Vector3(2f, 2f, 2f);
            marker.GetComponent<Renderer>().sharedMaterial = MakeMaterial("Landmark - temporary", new Color(0.35f, 0.28f, 0.19f));

            EditorSceneManager.SaveScene(scene, ScenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
            AssetDatabase.SaveAssets();
            Selection.activeGameObject = player;
            Debug.Log("WILDLAND SURVIVAL starter scene created. Replace prototype primitives with production assets during migration.");
        }

        private static Material MakeMaterial(string materialName, Color color)
        {
            Shader shader = Shader.Find("Universal Render Pipeline/Lit");
            if (shader == null) shader = Shader.Find("Standard");
            Material material = new Material(shader) { name = materialName, color = color };
            return material;
        }
    }
}
#endif
