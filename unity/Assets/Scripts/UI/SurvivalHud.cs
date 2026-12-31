using UnityEngine;using WildlandSurvival.Player;using WildlandSurvival.World;
namespace WildlandSurvival.UI {
 public sealed class SurvivalHud:MonoBehaviour {
  [SerializeField] SurvivalStats stats;[SerializeField] SurvivalInventory inventory;[SerializeField] Camera viewCamera;[SerializeField] BuildingPlacement building;
  string message="";float messageUntil;
  void Awake(){if(!stats)stats=FindObjectOfType<SurvivalStats>();if(!inventory)inventory=FindObjectOfType<SurvivalInventory>();if(!viewCamera)viewCamera=Camera.main;if(!building)building=FindObjectOfType<BuildingPlacement>();}
  void OnGUI(){float s=Mathf.Clamp(Screen.width/900f,.75f,1.5f);GUI.Box(new Rect(12,12,250*s,128*s),"WILDLAND SURVIVAL");
   if(stats)GUI.Label(new Rect(22,40,230,44),$"CAN {stats.Health:0}  AÇLIK {stats.Hunger:0}\nSUSUZLUK {stats.Thirst:0}");
   if(inventory)GUI.Label(new Rect(22,88,230,24),$"ODUN {inventory.Count("wood")}  TAŞ {inventory.Count("stone")}  LİF {inventory.Count("fiber")}");
   if(GUI.Button(new Rect(Screen.width-155*s,Screen.height-166*s,140*s,44*s),"TOPLA"))Gather();
   if(GUI.Button(new Rect(Screen.width-155*s,Screen.height-114*s,140*s,44*s),"KAMP ATEŞİ"))Notify(inventory&&inventory.CraftCampfire()?"Kamp ateşi üretildi":"8 odun + 5 taş gerekli");
   if(GUI.Button(new Rect(Screen.width-155*s,Screen.height-62*s,140*s,44*s),"TEMEL KUR"))Notify(building&&building.TryPlaceFoundation()?"Temel yerleştirildi":"12 odun + 4 taş ve düz zemin gerekli");
   if(Time.time<messageUntil)GUI.Label(new Rect(Screen.width*.32f,16,Screen.width*.6f,36),message);
  }
  void Notify(string text){message=text;messageUntil=Time.time+2.5f;}
  void Gather(){if(viewCamera&&inventory&&Physics.Raycast(viewCamera.transform.position,viewCamera.transform.forward,out RaycastHit hit,3.5f)){var node=hit.collider.GetComponentInParent<ResourceNode>();if(node){inventory.Gather(node);Notify("Kaynak toplandı");}else Notify("Bu nesne toplanamaz");}else Notify("Yakında kaynak yok");}
 }
}