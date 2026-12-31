#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using WildlandSurvival.Player;
using WildlandSurvival.UI;
using WildlandSurvival.World;
using WildlandSurvival.Networking;

namespace WildlandSurvival.Editor
{
 public static class WildlandStarterSceneGenerator
 {
  const string Folder="Assets/Scenes",PathName=Folder+"/WildlandPrototype.unity";
  const string TerrainAssetPath=Folder+"/WildlandTerrain.asset";
  const string MaterialFolder="Assets/Materials";
  [MenuItem("Wildland Survival/Create Starter Scene")]
  public static void CreateStarterScene()
  {
   if(!Directory.Exists(Folder))Directory.CreateDirectory(Folder);
   if(!Directory.Exists(MaterialFolder))Directory.CreateDirectory(MaterialFolder);
   AssetDatabase.Refresh();
   Scene scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
   RenderSettings.ambientMode=UnityEngine.Rendering.AmbientMode.Trilight;
   RenderSettings.ambientSkyColor=new Color(.43f,.57f,.70f);
   RenderSettings.ambientEquatorColor=new Color(.31f,.37f,.30f);
   RenderSettings.ambientGroundColor=new Color(.12f,.15f,.11f);
   RenderSettings.fog=true;RenderSettings.fogColor=new Color(.58f,.66f,.68f);
   RenderSettings.fogMode=FogMode.ExponentialSquared;RenderSettings.fogDensity=.0025f;
   ConfigureSkyAndLighting();
   var sun=new GameObject("Sun - Outdoor Lighting");var light=sun.AddComponent<Light>();
   light.type=LightType.Directional;light.intensity=1.15f;light.color=new Color(1f,.91f,.79f);light.shadows=LightShadows.Soft;
   sun.transform.rotation=Quaternion.Euler(38,-28,0);
   if(AssetDatabase.LoadAssetAtPath<TerrainData>(TerrainAssetPath)!=null)AssetDatabase.DeleteAsset(TerrainAssetPath);
   var data=new TerrainData{heightmapResolution=257,size=new Vector3(320,42,320)};
   AssetDatabase.CreateAsset(data,TerrainAssetPath);
   var heights=new float[257,257];
   for(int z=0;z<257;z++)for(int x=0;x<257;x++){
    float nx=x/256f,nz=z/256f;
    float hills=Mathf.PerlinNoise(nx*4.2f+2,nz*4.2f+7)*.07f;
    float ridges=Mathf.PerlinNoise(nx*2.1f+9,nz*2.1f+4)*.10f;
    float detail=Mathf.PerlinNoise(nx*18,nz*18)*.009f;
    heights[z,x]=Mathf.Clamp01(.025f+hills+ridges+detail);
    float lakeDistance=Vector2.Distance(new Vector2(x/256f*320f,z/256f*320f),new Vector2(70f,240f));
    float original=heights[z,x]*42f;
    if(lakeDistance<24f){
     float basinFloor=2.7f+1.55f*Mathf.Pow(lakeDistance/24f,2f);
     heights[z,x]=basinFloor/42f;
    }else if(lakeDistance<34f){
     float edgeFloor=4.25f;
     float blend=Mathf.SmoothStep(0f,1f,(lakeDistance-24f)/10f);
     heights[z,x]=Mathf.Lerp(edgeFloor,original,blend)/42f;
    }
   }
   data.SetHeights(0,0,heights);
   data.terrainLayers=CreateTerrainLayers();
   data.alphamapResolution=128;
   ConfigureGrassDetails(data);
   var terrainObj=Terrain.CreateTerrainGameObject(data);terrainObj.name="Wilderness Terrain";
   var terrain=terrainObj.GetComponent<Terrain>();terrain.heightmapPixelError=10;terrain.basemapDistance=650;
   terrain.drawInstanced=true;terrain.treeDistance=220;terrain.detailObjectDistance=70;
   ApplyTerrainSplat(data);
   CreateLake(new Vector3(70f,4.35f,240f));
   var player=new GameObject("Player");float startY=terrain.SampleHeight(new Vector3(160,0,160));
   player.transform.position=new Vector3(160,startY+1.1f,160);
   var cc=player.AddComponent<CharacterController>();cc.height=1.8f;cc.radius=.32f;cc.center=new Vector3(0,.9f,0);
   player.AddComponent<SurvivalPlayerController>();player.AddComponent<SurvivalStats>();player.AddComponent<SurvivalInventory>();
   player.AddComponent<SurvivalSaveSystem>();player.AddComponent<BuildingPlacement>();player.AddComponent<WildlandBackendClient>();
   var camObj=new GameObject("Player Camera");camObj.tag="MainCamera";camObj.transform.SetParent(player.transform,false);camObj.transform.localPosition=new Vector3(0,.65f,0);
   var cam=camObj.AddComponent<Camera>();cam.fieldOfView=75;cam.nearClipPlane=.05f;cam.farClipPlane=650;camObj.AddComponent<AudioListener>();
   CreateResource("Wood Node",ResourceNode.ResourceType.Wood,new Vector3(153,0,171),PrimitiveType.Cylinder,new Color(.30f,.21f,.13f),terrain);
   CreateResource("Stone Node",ResourceNode.ResourceType.Stone,new Vector3(173,0,164),PrimitiveType.Sphere,new Color(.42f,.44f,.43f),terrain);
   CreateResource("Fiber Node",ResourceNode.ResourceType.Fiber,new Vector3(146,0,143),PrimitiveType.Sphere,new Color(.22f,.39f,.17f),terrain);
   Random.InitState(81723);
   var pineMesh=CreatePineMesh();
   var pineObject=new GameObject("Pine Tree Mesh Asset");
   var pineFilter=pineObject.AddComponent<MeshFilter>();pineFilter.sharedMesh=pineMesh;
   var pineRenderer=pineObject.AddComponent<MeshRenderer>();
   pineRenderer.sharedMaterials=new[]{Mat("Bark",new Color(.25f,.16f,.09f)),Mat("Pine",new Color(.12f,.27f,.14f))};
   string pinePrefabPath="Assets/Models/WildlandPine.prefab";
   if(!Directory.Exists("Assets/Models"))Directory.CreateDirectory("Assets/Models");
   var pinePrefab=PrefabUtility.SaveAsPrefabAsset(pineObject,pinePrefabPath);
   Object.DestroyImmediate(pineObject);
   for(int i=0;i<150;i++){
    float x=Random.Range(10,310),z=Random.Range(10,310);
    if(Vector2.Distance(new Vector2(x,z),new Vector2(160,160))<17||Vector2.Distance(new Vector2(x,z),new Vector2(70,240))<27)continue;
    float y=terrain.SampleHeight(new Vector3(x,0,z));
    var tree=(GameObject)PrefabUtility.InstantiatePrefab(pinePrefab);
    tree.name="Pine Tree";tree.transform.position=new Vector3(x,y,z);MarkEnvironmentStatic(tree);
    float scale=Random.Range(.78f,1.42f);
    tree.transform.localScale=new Vector3(scale,Random.Range(.88f,1.28f)*scale,scale);
    tree.transform.rotation=Quaternion.Euler(0,Random.Range(0,360),Random.Range(-2f,2f));
   }
   // Add a second broadleaf tree silhouette to break up the pine-only skyline.
   var broadleafPrefab=CreateBroadleafPrefab();
   for(int i=0;i<48;i++){
    float x=Random.Range(12,308),z=Random.Range(12,308);
    if(Vector2.Distance(new Vector2(x,z),new Vector2(160,160))<20||Vector2.Distance(new Vector2(x,z),new Vector2(70,240))<29)continue;
    float y=terrain.SampleHeight(new Vector3(x,0,z));
    var tree=(GameObject)PrefabUtility.InstantiatePrefab(broadleafPrefab);
    tree.name="Broadleaf Tree";tree.transform.position=new Vector3(x,y,z);MarkEnvironmentStatic(tree);
    float scale=Random.Range(.85f,1.3f);
    tree.transform.localScale=new Vector3(scale,Random.Range(.9f,1.2f)*scale,scale);
    tree.transform.rotation=Quaternion.Euler(0,Random.Range(0,360),0);
   }
   var rockMaterials=new[]{
    Mat("Forest Rock Moss",new Color(.29f,.34f,.27f)),
    Mat("Forest Rock Slate",new Color(.34f,.36f,.35f)),
    Mat("Forest Rock Warm",new Color(.40f,.35f,.29f))
   };
   for(int i=0;i<65;i++){
    float x=Random.Range(8,312),z=Random.Range(8,312);
    if(Vector2.Distance(new Vector2(x,z),new Vector2(160,160))<13||Vector2.Distance(new Vector2(x,z),new Vector2(70,240))<25)continue;
    float y=terrain.SampleHeight(new Vector3(x,0,z));
    var rock=GameObject.CreatePrimitive(PrimitiveType.Sphere);rock.name="Low Poly Forest Rock";
    rock.transform.position=new Vector3(x,y+.22f,z);
    rock.transform.localScale=new Vector3(Random.Range(.35f,1.15f),Random.Range(.25f,.72f),Random.Range(.35f,1.05f));
    rock.transform.rotation=Random.rotation;rock.GetComponent<Renderer>().sharedMaterial=rockMaterials[Random.Range(0,rockMaterials.Length)];\n    rock.GetComponent<Renderer>().shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;MarkEnvironmentStatic(rock);
    Object.DestroyImmediate(rock.GetComponent<Collider>());
   }
   // Smaller pebble clusters add ground detail while keeping colliders disabled.
   var pebbleMaterials=new[]{rockMaterials[0],rockMaterials[1]};
   for(int i=0;i<90;i++){
    float x=Random.Range(6,314),z=Random.Range(6,314);
    if(Vector2.Distance(new Vector2(x,z),new Vector2(160,160))<11||Vector2.Distance(new Vector2(x,z),new Vector2(70,240))<25)continue;
    float y=terrain.SampleHeight(new Vector3(x,0,z));
    var pebble=GameObject.CreatePrimitive(PrimitiveType.Sphere);pebble.name="Forest Pebble";
    pebble.transform.position=new Vector3(x,y+.035f,z);
    pebble.transform.localScale=new Vector3(Random.Range(.10f,.24f),Random.Range(.045f,.11f),Random.Range(.10f,.22f));
    pebble.transform.rotation=Quaternion.Euler(Random.Range(-12f,12f),Random.Range(0,360),Random.Range(-12f,12f));
    pebble.GetComponent<Renderer>().sharedMaterial=pebbleMaterials[Random.Range(0,pebbleMaterials.Length)];\n    pebble.GetComponent<Renderer>().shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;MarkEnvironmentStatic(pebble);
    Object.DestroyImmediate(pebble.GetComponent<Collider>());
   }
   // Fallen timber gives the forest floor larger, readable landmarks.
   var logMaterial=Mat("Fallen Log Bark",new Color(.25f,.16f,.095f));
   var cutWoodMaterial=Mat("Fallen Log End",new Color(.48f,.34f,.20f));
   for(int i=0;i<24;i++){
    float x=Random.Range(10,310),z=Random.Range(10,310);
    if(Vector2.Distance(new Vector2(x,z),new Vector2(160,160))<15||Vector2.Distance(new Vector2(x,z),new Vector2(70,240))<27)continue;
    float y=terrain.SampleHeight(new Vector3(x,0,z));
    var log=GameObject.CreatePrimitive(PrimitiveType.Cylinder);log.name="Fallen Forest Log";
    log.transform.position=new Vector3(x,y+.22f,z);
    log.transform.rotation=Quaternion.Euler(0,Random.Range(0,360),Random.Range(78f,102f));
    log.transform.localScale=new Vector3(Random.Range(.13f,.19f),Random.Range(.65f,1.15f),Random.Range(.13f,.19f));
    log.GetComponent<Renderer>().sharedMaterial=logMaterial;\n    log.GetComponent<Renderer>().shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;MarkEnvironmentStatic(log);
    Object.DestroyImmediate(log.GetComponent<Collider>());
   }
   // Small stylized mushrooms add color accents; all decorative colliders are removed.
   var mushroomStem=Mat("Mushroom Stem",new Color(.78f,.70f,.53f));
   var mushroomCaps=new[]{
    Mat("Mushroom Cap Red",new Color(.62f,.19f,.12f)),
    Mat("Mushroom Cap Ochre",new Color(.67f,.43f,.16f))
   };
   for(int i=0;i<42;i++){
    float x=Random.Range(8,312),z=Random.Range(8,312);
    if(Vector2.Distance(new Vector2(x,z),new Vector2(160,160))<14||Vector2.Distance(new Vector2(x,z),new Vector2(70,240))<25)continue;
    float y=terrain.SampleHeight(new Vector3(x,0,z));
    var mushroom=new GameObject("Forest Mushroom");
    mushroom.transform.position=new Vector3(x,y,z);
    float scale=Random.Range(.7f,1.25f);
    var stem=GameObject.CreatePrimitive(PrimitiveType.Cylinder);
    stem.name="Mushroom Stem";stem.transform.SetParent(mushroom.transform,false);
    stem.transform.localPosition=new Vector3(0,.10f*scale,0);
    stem.transform.localScale=new Vector3(.055f*scale,.12f*scale,.055f*scale);
    stem.GetComponent<Renderer>().sharedMaterial=mushroomStem;
    Object.DestroyImmediate(stem.GetComponent<Collider>());
    var cap=GameObject.CreatePrimitive(PrimitiveType.Sphere);
    cap.name="Mushroom Cap";cap.transform.SetParent(mushroom.transform,false);
    cap.transform.localPosition=new Vector3(0,.23f*scale,0);
    cap.transform.localScale=new Vector3(.22f*scale,.105f*scale,.22f*scale);
    cap.GetComponent<Renderer>().sharedMaterial=mushroomCaps[Random.Range(0,mushroomCaps.Length)];
    Object.DestroyImmediate(cap.GetComponent<Collider>());\n    stem.GetComponent<Renderer>().shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;\n    cap.GetComponent<Renderer>().shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;MarkEnvironmentStatic(mushroom);
   }
   // Scatter compact, combined-mesh bushes to add mid-ground vegetation without many draw calls.
   var bushMesh=CreateBushMesh();
   var bushObject=new GameObject("Wildland Bush Mesh Asset");
   var bushFilter=bushObject.AddComponent<MeshFilter>();bushFilter.sharedMesh=bushMesh;
   var bushRenderer=bushObject.AddComponent<MeshRenderer>();
   bushRenderer.sharedMaterial=Mat("Forest Bush",new Color(.16f,.29f,.12f));
   bushRenderer.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;
   string bushPrefabPath="Assets/Models/WildlandBush.prefab";
   var bushPrefab=PrefabUtility.SaveAsPrefabAsset(bushObject,bushPrefabPath);
   Object.DestroyImmediate(bushObject);
   for(int i=0;i<95;i++){
    float x=Random.Range(7,313),z=Random.Range(7,313);
    if(Vector2.Distance(new Vector2(x,z),new Vector2(160,160))<12||Vector2.Distance(new Vector2(x,z),new Vector2(70,240))<25)continue;
    float y=terrain.SampleHeight(new Vector3(x,0,z));
    var bush=(GameObject)PrefabUtility.InstantiatePrefab(bushPrefab);
    bush.name="Forest Bush";bush.transform.position=new Vector3(x,y,z);MarkEnvironmentStatic(bush);
    float scale=Random.Range(.7f,1.35f);
    bush.transform.localScale=new Vector3(scale,Random.Range(.7f,1.05f)*scale,scale);
    bush.transform.rotation=Quaternion.Euler(0,Random.Range(0,360),0);
   }
   var hud=new GameObject("Survival HUD");var hudComp=hud.AddComponent<SurvivalHud>();
   var so=new SerializedObject(hudComp);so.FindProperty("stats").objectReferenceValue=player.GetComponent<SurvivalStats>();
   so.FindProperty("inventory").objectReferenceValue=player.GetComponent<SurvivalInventory>();
   so.FindProperty("viewCamera").objectReferenceValue=cam;so.ApplyModifiedPropertiesWithoutUndo();
   EditorSceneManager.SaveScene(scene,PathName);
   EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(PathName,true)};
   AssetDatabase.SaveAssets();Selection.activeGameObject=player;
   Debug.Log("WILDLAND SURVIVAL starter scene generated with procedural terrain, sky, lake, grass, mixed trees, bushes, rocks, fallen logs and mushrooms. Art remains a prototype.");
  }
  static void MarkEnvironmentStatic(GameObject root){
   var flags=StaticEditorFlags.BatchingStatic|StaticEditorFlags.OccludeeStatic;
   foreach(Transform child in root.GetComponentsInChildren<Transform>(true))
    GameObjectUtility.SetStaticEditorFlags(child.gameObject,flags);
  }
  static void ConfigureSkyAndLighting(){
   var skyShader=Shader.Find("Skybox/Procedural");
   if(skyShader!=null){
    const string skyPath="Assets/Materials/WildlandProceduralSky.mat";
    var sky=AssetDatabase.LoadAssetAtPath<Material>(skyPath);
    if(sky==null){sky=new Material(skyShader){name="Wildland Procedural Sky"};AssetDatabase.CreateAsset(sky,skyPath);}
    if(sky.HasProperty("_SunSize"))sky.SetFloat("_SunSize",.035f);
    if(sky.HasProperty("_AtmosphereThickness"))sky.SetFloat("_AtmosphereThickness",1.15f);
    if(sky.HasProperty("_SkyTint"))sky.SetColor("_SkyTint",new Color(.62f,.72f,.82f));
    if(sky.HasProperty("_GroundColor"))sky.SetColor("_GroundColor",new Color(.22f,.25f,.20f));
    RenderSettings.skybox=sky;
   }
   RenderSettings.ambientIntensity=1.05f;
   RenderSettings.reflectionIntensity=.72f;
   RenderSettings.defaultReflectionMode=DefaultReflectionMode.Skybox;
  }
  static GameObject CreateBroadleafPrefab(){
   if(!Directory.Exists("Assets/Models"))Directory.CreateDirectory("Assets/Models");
   var root=new GameObject("Wildland Broadleaf Tree");
   var trunk=GameObject.CreatePrimitive(PrimitiveType.Cylinder);
   trunk.name="Broadleaf Trunk";trunk.transform.SetParent(root.transform,false);
   trunk.transform.localPosition=new Vector3(0,.9f,0);trunk.transform.localScale=new Vector3(.20f,.9f,.20f);
   Object.DestroyImmediate(trunk.GetComponent<Collider>());
   var canopy=GameObject.CreatePrimitive(PrimitiveType.Sphere);
   canopy.name="Broadleaf Canopy";canopy.transform.SetParent(root.transform,false);
   canopy.transform.localPosition=new Vector3(0,2.05f,0);canopy.transform.localScale=new Vector3(1.65f,1.55f,1.65f);
   Object.DestroyImmediate(canopy.GetComponent<Collider>());
   var trunkRenderer=trunk.GetComponent<MeshRenderer>();
   var canopyRenderer=canopy.GetComponent<MeshRenderer>();
   trunkRenderer.sharedMaterial=Mat("Broadleaf Bark",new Color(.27f,.18f,.10f));
   canopyRenderer.sharedMaterial=Mat("Broadleaf Leaves",new Color(.24f,.38f,.16f));
   string path="Assets/Models/WildlandBroadleaf.prefab";
   var prefab=PrefabUtility.SaveAsPrefabAsset(root,path);
   Object.DestroyImmediate(root);
   return prefab;
  }
  static void CreateLake(Vector3 center){
   const int segments=64,rings=5;
   const float radius=23.5f;
   var vertices=new System.Collections.Generic.List<Vector3>();
   var triangles=new System.Collections.Generic.List<int>();
   vertices.Add(new Vector3(0,0,0));
   for(int ring=1;ring<=rings;ring++){
    float r=radius*ring/rings;
    for(int i=0;i<segments;i++){
     float angle=i*Mathf.PI*2f/segments;
     vertices.Add(new Vector3(Mathf.Cos(angle)*r,0,Mathf.Sin(angle)*r));
    }
   }
   for(int i=0;i<segments;i++){
    int next=(i+1)%segments;
    triangles.Add(0);triangles.Add(1+next);triangles.Add(1+i);
   }
   for(int ring=0;ring<rings-1;ring++){
    int startA=1+ring*segments,startB=startA+segments;
    for(int i=0;i<segments;i++){
     int next=(i+1)%segments;
     int a=startA+i,b=startA+next,c=startB+i,d=startB+next;
     triangles.Add(a);triangles.Add(b);triangles.Add(c);
     triangles.Add(b);triangles.Add(d);triangles.Add(c);
    }
   }
   if(!Directory.Exists("Assets/Models"))Directory.CreateDirectory("Assets/Models");
   const string lakeMeshPath="Assets/Models/WildlandLake.mesh";
   var oldMesh=AssetDatabase.LoadAssetAtPath<Mesh>(lakeMeshPath);
   if(oldMesh!=null)AssetDatabase.DeleteAsset(lakeMeshPath);
   var mesh=new Mesh{name="Wildland Lake Surface"};
   mesh.SetVertices(vertices);mesh.SetTriangles(triangles,0);mesh.RecalculateNormals();mesh.RecalculateBounds();
   AssetDatabase.CreateAsset(mesh,lakeMeshPath);
   var water=new GameObject("Freshwater Lake");
   water.transform.position=center;
   var filter=water.AddComponent<MeshFilter>();filter.sharedMesh=mesh;
   var renderer=water.AddComponent<MeshRenderer>();
   var material=Mat("Lake Water",new Color(.075f,.31f,.38f));
   if(material.HasProperty("_Metallic"))material.SetFloat("_Metallic",.22f);
   if(material.HasProperty("_Smoothness"))material.SetFloat("_Smoothness",.88f);
   renderer.sharedMaterial=material;
   renderer.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;
   renderer.receiveShadows=false;
  }
  static TerrainLayer[] CreateTerrainLayers(){
   const string textureFolder="Assets/Textures/Terrain";
   if(!Directory.Exists("Assets/Textures"))Directory.CreateDirectory("Assets/Textures");
   if(!Directory.Exists(textureFolder))Directory.CreateDirectory(textureFolder);
   AssetDatabase.Refresh();
   var grass=CreateTerrainTexture(textureFolder+"/Wildland_Grass.png",new Color(.20f,.31f,.13f),new Color(.34f,.40f,.19f));
   var dirt=CreateTerrainTexture(textureFolder+"/Wildland_Dirt.png",new Color(.25f,.19f,.12f),new Color(.39f,.30f,.19f));
   var rock=CreateTerrainTexture(textureFolder+"/Wildland_Rock.png",new Color(.27f,.28f,.27f),new Color(.48f,.47f,.43f));
   return new[]{CreateTerrainLayer("Wildland Grass",grass),CreateTerrainLayer("Wildland Dirt",dirt),CreateTerrainLayer("Wildland Rock",rock)};
  }
  static Texture2D CreateTerrainTexture(string path,Color dark,Color light){
   if(!File.Exists(path)){
    var texture=new Texture2D(256,256,TextureFormat.RGB24,false,true);
    var pixels=new Color[256*256];
    for(int y=0;y<256;y++)for(int x=0;x<256;x++){
     float n=Mathf.PerlinNoise(x*.035f,y*.035f)*.65f+Mathf.PerlinNoise(x*.11f+17,y*.11f+31)*.35f;
     pixels[y*256+x]=Color.Lerp(dark,light,n);
    }
    texture.SetPixels(pixels);texture.Apply();
    File.WriteAllBytes(path,texture.EncodeToPNG());Object.DestroyImmediate(texture);
    AssetDatabase.ImportAsset(path,ImportAssetOptions.ForceUpdate);
   }
   var importer=(TextureImporter)AssetImporter.GetAtPath(path);
   if(importer!=null){importer.wrapMode=TextureWrapMode.Repeat;importer.filterMode=FilterMode.Bilinear;importer.mipmapEnabled=true;importer.SaveAndReimport();}
   return AssetDatabase.LoadAssetAtPath<Texture2D>(path);
  }
  static TerrainLayer CreateTerrainLayer(string layerName,Texture2D texture){
   string path="Assets/Materials/"+layerName.Replace(" ","")+".terrainlayer";
   var existing=AssetDatabase.LoadAssetAtPath<TerrainLayer>(path);
   if(existing!=null){existing.diffuseTexture=texture;existing.tileSize=new Vector2(18,18);EditorUtility.SetDirty(existing);return existing;}
   var layer=new TerrainLayer{diffuseTexture=texture,tileSize=new Vector2(18,18)};
   AssetDatabase.CreateAsset(layer,path);return layer;
  }
  static void ConfigureGrassDetails(TerrainData data){
   const string texturePath="Assets/Textures/Terrain/Wildland_GrassDetail.png";
   if(!File.Exists(texturePath)){
    var tex=new Texture2D(64,64,TextureFormat.RGBA32,false,true);
    var pixels=new Color[64*64];
    for(int i=0;i<pixels.Length;i++)pixels[i]=new Color(0,0,0,0);
    for(int blade=0;blade<7;blade++){
     float center=8f+blade*8f;
     for(int y=4;y<58;y++){
      float t=(y-4)/54f;
      float x=center+Mathf.Sin(t*2.4f+blade)*((1f-t)*5f);
      int width=Mathf.Max(1,Mathf.RoundToInt(2.2f*(1f-t)));
      for(int dx=-width;dx<=width;dx++){
       int px=Mathf.RoundToInt(x)+dx;
       if(px>=0&&px<64){int index=y*64+px;pixels[index]=new Color(.20f+.12f*t,.32f+.18f*t,.10f,.92f);}
      }
     }
    }
    tex.SetPixels(pixels);tex.Apply();File.WriteAllBytes(texturePath,tex.EncodeToPNG());Object.DestroyImmediate(tex);
    AssetDatabase.ImportAsset(texturePath,ImportAssetOptions.ForceUpdate);
   }
   var importer=(TextureImporter)AssetImporter.GetAtPath(texturePath);
   if(importer!=null){importer.alphaIsTransparency=true;importer.mipmapEnabled=true;importer.SaveAndReimport();}
   var detailTexture=AssetDatabase.LoadAssetAtPath<Texture2D>(texturePath);
   var detail=new DetailPrototype{
    prototypeTexture=detailTexture,renderMode=DetailRenderMode.GrassBillboard,
    minWidth=.55f,maxWidth=1.15f,minHeight=.65f,maxHeight=1.35f,
    healthyColor=new Color(.36f,.52f,.23f),dryColor=new Color(.55f,.48f,.27f),
    noiseSpread=.18f,usePrototypeMesh=false,useInstancing=true
   };
   data.SetDetailResolution(512,8);
   data.detailPrototypes=new[]{detail};
   var density=new int[512,512];
   for(int z=0;z<512;z++)for(int x=0;x<512;x++){
    float n=Mathf.PerlinNoise(x*.035f+5,z*.035f+9);
    density[z,x]=n>.28f?Random.Range(0,4):0;
   }
   data.SetDetailLayer(0,0,0,density);
  }
  static void ApplyTerrainSplat(TerrainData data){
   int resolution=data.alphamapResolution;
   var maps=new float[resolution,resolution,3];
   for(int z=0;z<resolution;z++)for(int x=0;x<resolution;x++){
    float u=x/(float)(resolution-1),v=z/(float)(resolution-1);
    float steep=data.GetSteepness(u,v);
    float height=data.GetInterpolatedHeight(u,v)/data.size.y;
    float rock=Mathf.Clamp01(Mathf.InverseLerp(25f,48f,steep)+Mathf.InverseLerp(.57f,.78f,height)*.55f);
    float dirt=(1f-rock)*Mathf.Clamp01(1f-Mathf.InverseLerp(.10f,.28f,height))*.62f;
    float grass=Mathf.Max(.02f,1f-rock-dirt);
    float total=grass+dirt+rock;
    maps[z,x,0]=grass/total;maps[z,x,1]=dirt/total;maps[z,x,2]=rock/total;
   }
   data.SetAlphamaps(0,0,maps);
  }
  static Mesh CreateBushMesh(){
   const string meshPath="Assets/Models/WildlandBush.mesh";
   if(!Directory.Exists("Assets/Models"))Directory.CreateDirectory("Assets/Models");
   var existing=AssetDatabase.LoadAssetAtPath<Mesh>(meshPath);
   if(existing!=null)AssetDatabase.DeleteAsset(meshPath);
   var parts=new System.Collections.Generic.List<CombineInstance>();
   var temp=new System.Collections.Generic.List<GameObject>();
   Vector3[] offsets={new Vector3(-.30f,0,0),new Vector3(.28f,.02f,.08f),new Vector3(0,.12f,-.25f),new Vector3(.02f,.20f,.20f)};
   Vector3[] scales={new Vector3(.62f,.55f,.62f),new Vector3(.58f,.62f,.58f),new Vector3(.58f,.52f,.58f),new Vector3(.52f,.58f,.52f)};
   for(int i=0;i<offsets.Length;i++){
    var part=GameObject.CreatePrimitive(PrimitiveType.Sphere);
    part.transform.position=offsets[i];part.transform.localScale=scales[i];
    var filter=part.GetComponent<MeshFilter>();
    parts.Add(new CombineInstance{mesh=filter.sharedMesh,transform=part.transform.localToWorldMatrix});
    temp.Add(part);
   }
   var mesh=new Mesh{name="Wildland Low Poly Bush"};
   mesh.CombineMeshes(parts.ToArray(),true,true);
   mesh.RecalculateBounds();mesh.RecalculateNormals();
   foreach(var part in temp)Object.DestroyImmediate(part);
   AssetDatabase.CreateAsset(mesh,meshPath);
   return mesh;
  }
  static Mesh CreatePineMesh(){
   const string meshPath="Assets/Models/WildlandPine.mesh";
   if(!Directory.Exists("Assets/Models"))Directory.CreateDirectory("Assets/Models");
   var existing=AssetDatabase.LoadAssetAtPath<Mesh>(meshPath);
   if(existing!=null)AssetDatabase.DeleteAsset(meshPath);
   var vertices=new System.Collections.Generic.List<Vector3>();
   var bark=new System.Collections.Generic.List<int>();
   var leaves=new System.Collections.Generic.List<int>();
   AddCylinder(vertices,bark,8,.095f,0f,1.05f);
   AddCone(vertices,leaves,9,.72f,.48f,.62f);
   AddCone(vertices,leaves,9,.56f,.90f,.62f);
   AddCone(vertices,leaves,9,.39f,1.34f,.60f);
   var mesh=new Mesh{name="Wildland Low Poly Pine"};
   mesh.SetVertices(vertices);mesh.subMeshCount=2;
   mesh.SetTriangles(bark,0);mesh.SetTriangles(leaves,1);
   mesh.RecalculateNormals();mesh.RecalculateBounds();
   AssetDatabase.CreateAsset(mesh,meshPath);
   return mesh;
  }
  static void AddCylinder(System.Collections.Generic.List<Vector3> v,System.Collections.Generic.List<int> t,int sides,float radius,float bottom,float height){
   int start=v.Count;
   for(int i=0;i<sides;i++){float a=i*Mathf.PI*2/sides;float x=Mathf.Cos(a)*radius,z=Mathf.Sin(a)*radius;v.Add(new Vector3(x,bottom,z));v.Add(new Vector3(x,bottom+height,z));}
   for(int i=0;i<sides;i++){int n=(i+1)%sides;int a=start+i*2,b=start+n*2;t.Add(a);t.Add(b);t.Add(a+1);t.Add(a+1);t.Add(b);t.Add(b+1);}
  }
  static void AddCone(System.Collections.Generic.List<Vector3> v,System.Collections.Generic.List<int> t,int sides,float radius,float bottom,float height){
   int start=v.Count;v.Add(new Vector3(0,bottom+height,0));
   for(int i=0;i<sides;i++){float a=i*Mathf.PI*2/sides;v.Add(new Vector3(Mathf.Cos(a)*radius,bottom,Mathf.Sin(a)*radius));}
   for(int i=0;i<sides;i++){int a=start+1+i,b=start+1+(i+1)%sides;t.Add(start);t.Add(a);t.Add(b);}
  }
  static void CreateResource(string n,ResourceNode.ResourceType type,Vector3 pos,PrimitiveType primitive,Color color,Terrain terrain){
   pos.y=terrain.SampleHeight(pos);var root=new GameObject(n);root.transform.position=pos;
   var mesh=GameObject.CreatePrimitive(primitive);mesh.transform.SetParent(root.transform,false);
   mesh.transform.localPosition=new Vector3(0,primitive==PrimitiveType.Cylinder?1.15f:.55f,0);
   mesh.transform.localScale=primitive==PrimitiveType.Cylinder?new Vector3(.55f,1.15f,.55f):new Vector3(1.15f,.8f,1.15f);
   mesh.GetComponent<Renderer>().sharedMaterial=Mat(n+" Material",color);
   var node=root.AddComponent<ResourceNode>();var so=new SerializedObject(node);
   so.FindProperty("resourceType").enumValueIndex=(int)type;so.ApplyModifiedPropertiesWithoutUndo();
  }
  static Material Mat(string n,Color c){
   string safe=n.Replace("/","-").Replace("\\","-");
   string path=MaterialFolder+"/"+safe+".mat";
   var existing=AssetDatabase.LoadAssetAtPath<Material>(path);
   if(existing!=null){existing.color=c;EditorUtility.SetDirty(existing);return existing;}
   var shader=Shader.Find("Universal Render Pipeline/Lit");if(shader==null)shader=Shader.Find("Standard");
   var material=new Material(shader){name=n,color=c};
   AssetDatabase.CreateAsset(material,path);return material;
  }
 }
}
#endif
