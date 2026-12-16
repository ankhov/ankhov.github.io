import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export default {
  base:'./',
  build:{assetsInlineLimit:64000},
  plugins:[{
    name:'portfolio',
    transformIndexHtml(html){
      const texts=JSON.parse(read('content/ui.json')).en
      const metadata=existsSync('.data/projects.json')?JSON.parse(read('.data/projects.json')):{}
      const cards=JSON.parse(read('content/projects.yaml')).map((p,index)=>{
        if(!/^[\w.-]+$/.test(p.id)) throw Error('Invalid repository')
        const date=metadata[p.id]?.updated
        const updated=/^\d{4}-\d{2}-\d{2}$/.test(date)?'<time datetime="'+date+'"><span data-t="updated"></span> '+date+'</time>':''
        const [first,second]=p.id==='NDE'?['route','delay']:['fit','residual']
        return `<article data-id="${p.id}"><div class="instruments"><small>0${index+1} / <span data-t="sim"></span></small><div class="modes"><button aria-pressed="true" data-t="${first}"></button><button aria-pressed="false" data-t="${second}"></button></div></div><pre aria-hidden="true"></pre><h3>${escape(p.title)}</h3>
          <small>${escape(p.tech)}</small><p lang="en">${escape(p.en)}</p><p lang="ru">${escape(p.ru)}</p>
          <div class="source"><a href="https://github.com/ankhov/${p.id}">GitHub ↗</a>${updated}</div></article>`
      }).join('')
      return html.replace('<!--projects-->',()=>cards).replace(/data-t="(\w+)"><\//g,(_,key)=>'data-t="'+key+'">'+escape(texts[key])+'</')
    },
    closeBundle(){
      if(!this.meta.watchMode && process.argv.includes('build')){
        mkdirSync('preview',{recursive:true})
        const page=read('dist/index.html')
          .replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/,(_,path)=>'<style>'+read('dist/'+path)+'</style>')
          .replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/,(_,path)=>'<script type="module">'+read('dist/'+path)+'</script>')
        writeFileSync('preview/ankhov.html',page)
      }
    }
  }]
}
