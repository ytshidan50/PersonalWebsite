import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
export function database(){
 const local=new DatabaseSync(':memory:');
 for(const file of fs.readdirSync('drizzle').filter(v=>v.endsWith('.sql')).sort())local.exec(fs.readFileSync('drizzle/'+file,'utf8'));
 return {prepare(sql){
  const stmt=local.prepare(sql);
  return {bind(...values){
   return {first:()=>stmt.get(...values),all:()=>({results:stmt.all(...values)}),run:()=>stmt.run(...values)}
  }}
 }}
}
