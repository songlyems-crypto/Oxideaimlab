using UnityEngine;using WildlandSurvival.Player;using WildlandSurvival.World;
namespace WildlandSurvival.UI {
 public sealed class SurvivalHud:MonoBehaviour {
  [SerializeField] SurvivalStats stats;[SerializeField] SurvivalInventory inventory;[SerializeField] Camera viewCamera;string message="";float messageUntil;
  void Awake(){if(!stats)stats=FindObjectOfType<SurvivalStats>();if(!inventory)inventory=FindObjectOfType<SurvivalInventory>();if(!viewCamera)viewCamera=Camera.main;}
  void OnGUI(){float s=Mathf.Clamp(Screen.width/900f,.75f,1.5f);GUI.Box(new Rect(12,12,235*s,115*s),"WILDLAND SURVIVAL");
   if(stats)GUI.Label(new Rect(22,40,220,24),$"CAN {stats.Health:0}  AÇLIK {stats.Hunger:0}\nSUSUZLUK {stats.Thirst:0}");
   if(inventory)GUI.Label(new Rect(22,83,220,24),$"ODUN {inventory.Count("wood")}  TAŞ {inventory.Count("stone")}");
   if(GUI.Button(new Rect(Screen.width-155*s,Screen.height-112*s,140*s,46*s),"TOPLA"))Gather();
   if(GUI.Button(new Rect(Screen.width-155*s,Screen.height-58*s,140*s,46*s),"KAMP ATEŞİ"))message=inventory&&inventory.CraftCampfire()?"Kamp ateşi üretildi":"8 odun + 5 taş gerekli";
   if(Time.time<messageUntil)GUI.Label(new Rect(Screen.width*.35f,16,Screen.width*.5f,35),message);
  }
  void Gather(){if(viewCamera&&inventory&&Physics.Raycast(viewCamera.transform.position,viewCamera.transform.forward,out RaycastHit hit,3.5f)){var node=hit.collider.GetComponentInParent<ResourceNode>();if(node){inventory.Gather(node);message="Kaynak toplandı";}else message="Bu nesne toplanamaz";}else message="Yakında kaynak yok";messageUntil=Time.time+2.5f;}
 }
}