import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs'

const projects=JSON.parse(readFileSync('content/projects.yaml','utf8'))
const file='.data/projects.json'
const cache=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{}
const records={}
for(const {id} of projects){
  if(!/^[\w.-]+$/.test(id))throw Error('Invalid repository name')
  try{
    const result=await fetch('https://api.github.com/repos/ankhov/'+id,{
      signal:AbortSignal.timeout(8000),redirect:'error'
    })
    if(!result.ok)throw Error('GitHub HTTP '+result.status)
    const repo=await result.json()
    if(repo.private || repo.full_name.toLowerCase()!==('ankhov/'+id).toLowerCase())throw Error('Unexpected repository')
    records[id]={updated:new Date(repo.pushed_at).toISOString().slice(0,10)}
  }catch(error){
    console.warn(id,error.message,'Using last available metadata')
    if(cache[id])records[id]=cache[id]
  }
}
mkdirSync('.data',{recursive:true})
writeFileSync(file,JSON.stringify(records,null,2)+'\n')
