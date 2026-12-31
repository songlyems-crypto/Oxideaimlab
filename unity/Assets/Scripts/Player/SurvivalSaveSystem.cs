using System;
using System.Collections;
using System.IO;
using UnityEngine;

namespace WildlandSurvival.Player
{
 [Serializable]
 public sealed class SurvivalSaveData
 {
  public int version=1;
  public float health=100;
  public float hunger=100;
  public float thirst=100;
  public InventorySaveItem[] inventory=new InventorySaveItem[0];
 }

 [DisallowMultipleComponent]
 public sealed class SurvivalSaveSystem : MonoBehaviour
 {
  const string SaveFileName="wildland-survival-save.json";
  [SerializeField,Min(15)] float autosaveInterval=60f;
  [SerializeField] SurvivalStats stats;
  [SerializeField] SurvivalInventory inventory;
  string SavePath=>Path.Combine(Application.persistentDataPath,SaveFileName);

  void Awake()
  {
   if(!stats) stats=GetComponent<SurvivalStats>();
   if(!inventory) inventory=GetComponent<SurvivalInventory>();
  }

  void Start()
  {
   Load();
   StartCoroutine(AutosaveLoop());
  }

  IEnumerator AutosaveLoop()
  {
   while(true)
   {
    yield return new WaitForSeconds(Mathf.Max(15,autosaveInterval));
    Save();
   }
  }

  public void Save()
  {
   if(!stats || !inventory) return;
   try
   {
    var data=new SurvivalSaveData
    {
     health=stats.Health,
     hunger=stats.Hunger,
     thirst=stats.Thirst,
     inventory=inventory.ExportItems()
    };
    string path=SavePath;
    string temporaryPath=path+".tmp";
    Directory.CreateDirectory(Application.persistentDataPath);
    File.WriteAllText(temporaryPath,JsonUtility.ToJson(data));
    File.Copy(temporaryPath,path,true);
    File.Delete(temporaryPath);
   }
   catch(Exception exception)
   {
    Debug.LogError("WILDLAND SURVIVAL save failed: "+exception.Message);
   }
  }

  public void Load()
  {
   if(!stats || !inventory || !File.Exists(SavePath)) return;
   try
   {
    var data=JsonUtility.FromJson<SurvivalSaveData>(File.ReadAllText(SavePath));
    if(data==null || data.version!=1) return;
    stats.RestoreSnapshot(data.health,data.hunger,data.thirst);
    inventory.ImportItems(data.inventory);
   }
   catch(Exception exception)
   {
    Debug.LogError("WILDLAND SURVIVAL save could not be loaded: "+exception.Message);
   }
  }

  void OnApplicationPause(bool paused){if(paused) Save();}
  void OnApplicationQuit(){Save();}
 }
}