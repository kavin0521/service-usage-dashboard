import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {clean} from './usage.js'

const file = new URL('./service-usage.json', import.meta.url)
const payload = JSON.stringify(clean(JSON.parse(readFileSync(file,"utf8"))))
const types = {'/':'text/html','/style.css':'text/css','/app.js':'text/javascript','/metrics.js':'text/javascript','/api/usage':'application/json'}
const port = Number(process.env.PORT || 3000)
createServer((req,res) => {
  const path = req.url.split('?')[0]
  if (!Object.hasOwn(types,path)) return res.writeHead(404).end('Not found')
  res.writeHead(200, {'Content-Type': types[path]+'; charset=utf-8', 'Cache-Control':'no-store'})
  res.end(path === '/api/usage' ? payload : readFileSync(new URL('./public'+(path==='/'?'/index.html':path), import.meta.url)))
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
