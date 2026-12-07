const express = require("express");
const app =  express();
const mongoose = require("mongoose");
const path = require("path");
const chat = require("./models/chats.js");
const methodOverride = require("method-override");
const ExpressError = require("./ExpressError.js");


app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));

main()
    .then(() => {
      console.log("Connected to MongoDB");
    })
    .catch((err) => console.log(err));

async function main() {
  await mongoose.connect("mongodb://127.0.0.1:27017/fakewhatapp");
}

// index route
app.get("/chats", async (req, res) => {
    try{
        let chats = await chat.find();
        // console.log(chats);
        // res.send("working");
        res.render("index.ejs", { chats });
    }
    catch(err){
        next(err);
    }
});

// New route
app.get("/chats/new", (req, res) => {
    // throw new ExpressError(404, "Page not found");
    res.render("new.ejs");
});

// create route

app.post("/chats", wrapAsync(async (req, res, next) => {
    
        let {from , to, msg} = req.body;
        let newChat = new chat({
            from:from,
            to:to,
            msg:msg,
            created_at: new Date(),   
        });
        await newChat.save();
        // newChat
        //     .save()
        //     .then(() => {
        //         console.log("chat was saved")
        //     })
        //     .catch((err) => {
        //         console.log(err)
        //     });  

        res.redirect("/chats");
    
}));

function wrapAsync(fn) {
    return function(req, res, next) {
        fn(req, res, next).catch(err => next(err));
    };
}


// NEW - Show route (handling async errors)
app.get("/chats/:id", wrapAsync(async (req, res, next) => {
    let {id} = req.params;
    let cha = await chat.findById(id);
    if(!cha){
        next(new ExpressError(404, "Chat not found"));
    }
    res.render("show.ejs",{chat: cha});
}));

// EDIT route
app.get("/chats/:id/edit", wrapAsync(async (req, res, next) => {
    let {id} = req.params;
    let cha = await chat.findById(id);
    console.log(cha);
    res.render("edit.ejs",{chat: cha});
}));
    

// UPDATE route
app.put("/chats/:id", wrapAsync(async (req, res, next) => {
    let {id} = req.params;
    let{ msg: newMsg} = req.body;
    let updatedchat = await chat.findByIdAndUpdate(id,{msg:newMsg,updated_at:new Date()},{runValidators:true,new:true});

    console.log(updatedchat);
    res.redirect("/chats");
    
}));

// delete route
app.delete("/chats/:id", wrapAsync(async (req,res,next) =>{
    let {id} = req.params;
    let Deletedchat = await chat.findByIdAndDelete(id);
    console.log(Deletedchat);
    res.redirect("/chats");
    
}));

app.get("/",(req,res) => {
    res.send("root is working");
});

const handleValidationError = (err) => {
    console.log("This is a validation error. please follow the instructions");
    console.dir(err.message);
    return err;
};

app.use((err,req,res,next) => {
    console.log(err.name);
    if(err.name === "ValidationError"){
        err = handleValidationError(err);
    }
    next(err);
});

// Error handling middleware
app.use((err,req,res,next) => {
    let {status = 500, message = "Something went wrong"} = err;
    res.status(status).send(message);
});

app.listen(8080, () => {
    console.log("Server is running on port 8080");
});