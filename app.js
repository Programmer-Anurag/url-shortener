import { readFile } from "fs/promises";
import {createServer} from "http";
import path from "path";
import crypto from "crypto"
import { writeFile } from "fs/promises";

const PORT=process.env.PORT||3000;

const DATA_FILE=path.join("data",`links.json`);

const serveFile=async(res,filepath,contenttype)=>{
      try {
            const data=await readFile(filepath);
            res.writeHead(200,{"Content-Type":contenttype})
            res.end(data); 
        
     } catch (error) {
                res.writeHead(404,{"Content-Type":"text/plain"})
                res.end("404 page not found");
     }
}

const loadlinks=async()=>{
   try {
        const data=await readFile(DATA_FILE,"utf-8");
        if (!data.trim()) {
          return {};
         }
        return JSON.parse(data);
   } catch (error) {
      if(error.code==="ENOENT")
      {
         await writeFile(DATA_FILE,JSON.stringify({}));
         return {};
      }
      throw error;
   }
}

const savelinks=async(links)=>{
   await writeFile(DATA_FILE,JSON.stringify(links));
}
const server=createServer(async(req,res)=>{
        console.log(req.url);
     if(req.method==="GET"){
        if(req.url==="/"){
             return serveFile(res,path.join("public","index.html"),"text/html");
            
         }
         else if(req.url==="/style.css"){
                return serveFile(res,path.join("public","style.css"),"text/css");           
        }
        else if(req.url==="/links"){
         const links=await loadlinks();
         res.writeHead(200,{"Content-Type":"application/json"})
         return res.end(JSON.stringify(links))
        }
        else{
         const links=await loadlinks();
         const shortCode=req.url.slice(1);

         if(links[shortCode]){
            res.writeHead(302,{location:links[shortCode]})
            return res.end();
         }
          
          res.writeHead(404,{"Content-Type":"text/plain"})
          return res.end("shortened url is not found")
         
        }
     }

     if(req.method==="POST"  && req.url==="/shorten") 
     {
         const links=await loadlinks();

         let body="";
         req.on("data",(chunk)=>body+=chunk);
         req.on(`end`,async()=>{
            console.log(body);
            const {shortCode,url}=JSON.parse(body);
            if(!url){
               res.writeHead(400,{"Content-Type":"text/plain"})
               return res.end("url is required")
            }
            const finalshortcode=shortCode||crypto.randomBytes(4).toString("hex");
           
            if(links[finalshortcode]){
               res.writeHead(400,{"Content-Type":"text/plain"})
               return res.end("Short code already exist please chose another")
            }

            links[finalshortcode]=url;
            await savelinks(links);
           res.writeHead(200,{"Content-Type":"application/json"})
           res.end(JSON.stringify({success:true,shortCode:finalshortcode}));

         })
     }
});

server.listen(PORT,"0.0.0.0",()=>{
    console.log(`server is running ${PORT}`);
})