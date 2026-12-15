const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.avif':'image/avif'}
const server=http.createServer((req,res)=>{
 if(req.headersDistinct?.host?.length>1){res.writeHead(400);res.end();return}
 if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)){res.writeHead(421);res.end();return}
 let p=req.url.split('?')[0];if(p==='/')p='/index.html'
 const ext=path.extname(p)
 if(!['GET','HEAD'].includes(req.method)||!Object.hasOwn(mime,ext)||(ext==='.html'&&p!=='/index.html')||!/^\/(index\.html|(web|assets)\/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*)$/.test(p)){res.writeHead(404);res.end();return}
 fs.readFile(path.join(__dirname,p),(err,b)=>{
  if(err){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':mime[ext],'Content-Security-Policy':"default-src 'self'; connect-src 'none'; img-src 'self' data:; frame-ancestors 'none'; form-action 'none'; object-src 'none'; base-uri 'none'",'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  res.end(req.method==='HEAD'?undefined:b)
 })
})
const port=Number(process.env.PORT)||4644
server.listen(port,'127.0.0.1',()=>console.log('Private concept, version 2, on http://127.0.0.1:'+port+'/'))
