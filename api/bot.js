const TelegramBot = require("node-telegram-bot-api")
const fs = require("fs")
const config = require("../config")

const bot = new TelegramBot(config.BOT_TOKEN, { webHook: true })

const usersFile = "./data/users.json"
const participantsFile = "./data/participants.json"
const giveawayFile = "./data/giveaway.json"

function read(file){
 return JSON.parse(fs.readFileSync(file))
}

function write(file,data){
 fs.writeFileSync(file,JSON.stringify(data,null,2))
}

function joinMessage(chatId){

 bot.sendMessage(chatId,
 "Join the channel to start using the bot",
 {
  reply_markup:{
   inline_keyboard:[
    [
     {text:"JOIN CHANNEL",url:config.CHANNEL_LINK}
    ],
    [
     {text:"✅ VERIFY",callback_data:"verify"}
    ]
   ]
  }
 })

}

bot.onText(/\/start/,msg=>{

 const userId = msg.from.id

 let users = read(usersFile)

 if(!users.includes(userId)){
  users.push(userId)
  write(usersFile,users)
 }

 joinMessage(msg.chat.id)

})

bot.on("callback_query",async q=>{

 const userId = q.from.id

 if(q.data=="verify"){

  bot.sendMessage(userId,
`Welcome ${q.from.first_name} 🥰

You have been verified

Your ID: ${userId}`,
{
 reply_markup:{
  inline_keyboard:[
   [
    {text:"🎉 PARTICIPATE",callback_data:"participate"}
   ]
  ]
 }
})

 }

 if(q.data=="participate"){

  let giveaway = read(giveawayFile)

  if(!giveaway.active){

   bot.sendMessage(userId,
`No giveaway is ongoing.

Wait for next giveaway.

Meanwhile check this channel:
${config.CHANNEL_LINK}`)

   return
  }

  if(giveaway.hold){

   bot.sendMessage(userId,
`Giveaway is currently on hold.

Check channel for updates:
${config.CHANNEL_LINK}`)

   return
  }

  bot.sendMessage(userId,"Send your name for giveaway")

 }

})

bot.on("message",async msg=>{

 if(!msg.text) return
 if(msg.text.startsWith("/")) return

 let giveaway = read(giveawayFile)

 if(!giveaway.active) return

 const userId = msg.from.id

 let participants = read(participantsFile)

 let exist = participants.find(x=>x.user==userId && x.giveaway==giveaway.giveaway_id)

 if(exist){

  bot.sendMessage(userId,
`You already participated.

Your name link:
${exist.link}

Channel link:
${config.CHANNEL_LINK}`)

  return
 }

 bot.sendMessage(userId,"Adding your name to giveaway...")

 let post = await bot.sendMessage(config.CHANNEL_ID,msg.text)

 let link = `https://t.me/c/${String(config.CHANNEL_ID).replace("-100","")}/${post.message_id}`

 participants.push({
  user:userId,
  name:msg.text,
  link:link,
  giveaway:giveaway.giveaway_id
 })

 write(participantsFile,participants)

 bot.sendMessage(userId,
`Your name link:
${link}

Channel link:
${config.CHANNEL_LINK}

Increase your votes ❤️`)

})

/* ADMIN COMMANDS */

bot.onText(/\/new/,msg=>{

 if(msg.from.id!=config.OWNER_ID) return

 let giveaway = read(giveawayFile)

 giveaway.active=true
 giveaway.hold=false
 giveaway.giveaway_id+=1

 write(giveawayFile,giveaway)

 bot.sendMessage(msg.chat.id,"New giveaway started")

})

bot.onText(/\/end/,msg=>{

 if(msg.from.id!=config.OWNER_ID) return

 let giveaway = read(giveawayFile)

 giveaway.active=false

 write(giveawayFile,giveaway)

 bot.sendMessage(msg.chat.id,"Giveaway ended")

})

bot.onText(/\/hold/,msg=>{

 if(msg.from.id!=config.OWNER_ID) return

 let giveaway = read(giveawayFile)

 giveaway.hold=true

 write(giveawayFile,giveaway)

 bot.sendMessage(msg.chat.id,"Giveaway is now on hold")

})

bot.onText(/\/unhold/,msg=>{

 if(msg.from.id!=config.OWNER_ID) return

 let giveaway = read(giveawayFile)

 giveaway.hold=false

 write(giveawayFile,giveaway)

 bot.sendMessage(msg.chat.id,"Giveaway resumed")

})

bot.onText(/\/broadcast (.+)/,(msg,match)=>{

 if(msg.from.id!=config.OWNER_ID) return

 let text = match[1]

 let users = read(usersFile)

 users.forEach(id=>{
  bot.sendMessage(id,text).catch(()=>{})
 })

 bot.sendMessage(msg.chat.id,"Broadcast sent")

})

module.exports = async (req, res) => {

 if (req.method === "POST") {
  bot.processUpdate(req.body)
  res.status(200).send("ok")
 } else {
  res.status(200).send("Bot running")
 }

}
