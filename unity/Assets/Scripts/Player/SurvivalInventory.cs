using System;
using System.Collections.Generic;
using UnityEngine;
using WildlandSurvival.World;

namespace WildlandSurvival.Player
{
 [Serializable] public sealed class InventorySaveItem
 {
  public string id;
  public int amount;
 }

 public sealed class SurvivalInventory : MonoBehaviour
 {
  readonly Dictionary<string,int> items = new Dictionary<string,int>();

  public int Count(string id) => !string.IsNullOrEmpty(id) && items.TryGetValue(id,out int n) ? n : 0;

  public void Add(string id,int amount)
  {
   if(string.IsNullOrEmpty(id) || amount<=0) return;
   long total=(long)Count(id)+amount;
   items[id]=(int)Math.Min(9999L,total);
  }

  public bool Consume(string id,int amount)
  {
   if(string.IsNullOrEmpty(id) || amount<=0 || Count(id)<amount) return false;
   items[id]-=amount;
   if(items[id]<=0) items.Remove(id);
   return true;
  }

  public bool CraftCampfire()
  {
   if(Count("wood")<8 || Count("stone")<5) return false;
   if(!Consume("wood",8) || !Consume("stone",5)) return false;
   Add("campfire",1);
   return true;
  }

  public void Gather(ResourceNode node)
  {
   if(node==null) return;
   int amount=node.Gather();
   if(amount>0) Add(node.Type.ToString().ToLowerInvariant(),amount);
  }

  public InventorySaveItem[] ExportItems()
  {
   var result=new List<InventorySaveItem>(items.Count);
   foreach(var pair in items)
    result.Add(new InventorySaveItem { id=pair.Key, amount=pair.Value });
   return result.ToArray();
  }

  public void ImportItems(InventorySaveItem[] savedItems)
  {
   items.Clear();
   if(savedItems==null) return;
   foreach(var entry in savedItems)
   {
    if(entry==null || string.IsNullOrEmpty(entry.id) || entry.amount<=0) continue;
    Add(entry.id,entry.amount);
   }
  }
 }
}