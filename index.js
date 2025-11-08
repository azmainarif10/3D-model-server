const express = require("express")
const app = express()
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const cors = require('cors')
const PORT=3000;
require("dotenv").config(); 
const admin = require("firebase-admin");

const serviceAccount = require("./firebase-adminsdk.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

app.use(express.json())
app.use(cors())


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@ae.lom2zra.mongodb.net/?appName=aE`;

const client = new MongoClient(uri, {
        serverApi: {
            version: ServerApiVersion.v1,
            strict: true,
            deprecationErrors: true,
        }
    })

   const verifyFireToken = async (req,res,next) =>{

       const authorization = req.headers.authorization
       console.log(authorization)
       if(!authorization){
         return res.status(401).send({message:"unauthorized access"})
       }

       const token = authorization.split(' ')[1]
       if(!token){
       return res.status(401).send({message:"unauthorized access"})
       }

        try{

        const decoded =   await admin.auth().verifyIdToken(token)
       console.log(decoded)
         req.token_email = decoded.email
          next()
        }catch(error){
             console.error("Firebase Token Verification Error:", error.code, error.message);
        return res.status(401).send({ 
            message: "Unauthorized: Invalid or expired token.",
            error_code: error.code 
        });
        }

   }

 async function run(){


    try{

          // await client.connect()
         //  await client.db("modeldb").command({ping:1})
     console.log("Pinged your deployment. You successfully connected to MongoDB!");
     
     
     app.listen(PORT ,()=>{
        
        console.log(`Express Server is running on http://localhost:${PORT}`);

     })

    }catch(error){
       console.log(error)
    }
    


 }


 app.get("/lastest-model", async (req,res)=>{

 const db =client.db("modeldb")
 const modelCollection = db.collection("models")

 const result = await modelCollection.find({}).sort({created_at:-1}).limit(6).toArray()
 res.send(result)


 })

 app.get("/model-detail/:id", async (req,res)=>{

 const id = req.params.id
  const db =client.db("modeldb")
 const modelCollection = db.collection("models")
 const result = await modelCollection.findOne({_id:new ObjectId(id)})
 res.send(result)


 })

 app.put("/update-model/:id",async (req,res)=>{
   const {id} = req.params
  const db =client.db("modeldb")
  const update = req.body
 const modelCollection = db.collection("models")
 const result = await modelCollection.updateOne({_id:new ObjectId(id)},{$set:update})
 res.send(result)


 })

  app.post("/add-model",async (req,res)=>{
  const db =client.db("modeldb")
  const update = req.body
 const modelCollection = db.collection("models")
 const result = await modelCollection.insertOne(update)
 res.send(result)


 })

  app.get("/my-model",verifyFireToken,async (req,res)=>{
   const email = req.query.email

   if (email !== req.token_email) {
    return res.status(403).send({ message: "forbidden access" });
  }
  const db =client.db("modeldb")
 const modelCollection = db.collection("models")
 const result = await modelCollection.find({created_by:email}).toArray()
 res.send(result)


 })


 run().catch(console.dir);