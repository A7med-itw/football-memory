import {expect,it} from 'vitest'
import {database,uid} from './postgres'
it('isolates immutable review events, profiles, draft content and admin summaries',async()=>{
 const {db,login}=await database()
 try{
 await login(1)
 const insert=(user:number)=>db.query("insert into reviews(owner,id,target,at,mode,correct,hints) values($1,$2,'bvb',now(),'write',true,0)",[uid(user),uid(4)])
 await insert(1)
 await expect(insert(1)).rejects.toThrow()
 await expect(insert(2)).rejects.toThrow()
 await expect(db.query('delete from reviews')).rejects.toThrow()
 await expect(db.query('select admin_stats()')).rejects.toThrow()
 await login(2)
 expect((await db.query('select * from reviews')).rows).toHaveLength(0)
 const club="insert into clubs(id,data) values ('bvb','{\"en\":\"BVB\",\"ar\":\"دورتموند\",\"country\":\"DE\",\"region\":\"EU\",\"crests\":[],\"source\":\"https://example.org\"}')"
 await expect(db.query(club)).rejects.toThrow()
 await login(3,true)
 await db.query(club)
 expect((await db.query('select admin_stats() as stats')).rows[0]).toMatchObject({stats:{reviews:1}})
 await login(0)
 expect((await db.query('select * from clubs')).rows).toHaveLength(0)
 await expect(db.query('select * from reviews')).rejects.toThrow()
 }finally{await db.close()}
})
