using System.Collections.Generic;using UnityEngine;using WildlandSurvival.World;
namespace WildlandSurvival.Player {
 public sealed class SurvivalInventory:MonoBehaviour {
  readonly Dictionary<string,int> items=new Dictionary<string,int>();
  public int Count(string id)=>items.TryGetValue(id,out int n)?n:0;
  public void Add(string id,int amount){if(string.IsNullOrEmpty(id)||amount<=0)return;items[id]=Mathf.Clamp(Count(id)+amount,0,9999);}
  public bool Consume(string id,int amount){if(amount<=0||Count(id)<amount)return false;items[id]-=amount;return true;}
  public bool CraftCampfire(){if(Count("wood")<8||Count("stone")<5)return false;Consume("wood",8);Consume("stone",5);Add("campfire",1);return true;}
  public void Gather(ResourceNode node){if(node==null)return;int n=node.Gather();Add(node.Type.ToString().ToLowerInvariant(),n);}
 }
}