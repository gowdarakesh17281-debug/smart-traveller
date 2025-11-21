const express = require("express");
const cors = require("cors");
const app = express();

app.use(cors());
app.use(express.json());

const GEO = "b5c6b3b0c1134a1c8516991ed1053df6";

// Dummy login
app.post("/login", (req,res)=>{
  const {email,password} = req.body;
  if (email === "admin@gmail.com" && password === "123456") {
    return res.json({ token:"mytoken123" });
  }
  res.status(401).json({message:"Unauthorized"});
});

// Auth check
app.use((req,res,next)=>{
  if (req.headers.authorization === "Bearer mytoken123") next();
  else res.status(401).json({message:"Unauthorized"});
});

// Geocoding
app.get("/geocode", async (req,res)=>{
  const city = req.query.city;
  const url =
    `https://api.geoapify.com/v1/geocode/search?text=${city}&apiKey=${GEO}`;

  const r = await fetch(url);
  const d = await r.json();

  if (!d.features || d.features.length === 0)
    return res.status(404).json({message:"Not found"});

  const p = d.features[0].properties;
  res.json({lat:p.lat,lon:p.lon});
});

// Route
app.get("/route", async (req,res)=>{
  const {startLat,startLon,endLat,endLon} = req.query;

  const url =
    `https://api.geoapify.com/v1/routing?waypoints=${startLat},${startLon}|${endLat},${endLon}&mode=drive&apiKey=${GEO}`;

  const r = await fetch(url);
  const d = await r.json();

  const points = d.features[0].geometry.coordinates[0]
    .map(p=> ({lat:p[1],lon:p[0]}));

  res.json({
    geometry:points,
    distance_km:(d.features[0].properties.distance/1000).toFixed(2),
    time_min:(d.features[0].properties.time/60).toFixed(1)
  });
});

// Weather
app.get("/weather", async (req,res)=>{
  const city = req.query.city;

  const url =
    `https://api.geoapify.com/v1/geocode/search?text=${city}&apiKey=${GEO}`;

  const r1 = await fetch(url);
  const d1 = await r1.json();
  const p = d1.features[0].properties;

  const wx =
    `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current_weather=true`;

  const r2 = await fetch(wx);
  const d2 = await r2.json();

  res.json({
    temp:d2.current_weather.temperature,
    description:"clear sky"
  });
});

// Weather by coordinates
app.get("/weatherByCoords", async (req,res)=>{
  const {lat,lon} = req.query;

  const wx =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;

  const r = await fetch(wx);
  const d = await r.json();

  res.json({
    temp:d.current_weather.temperature,
    description:"clear sky"
  });
});

// Nearby Places
app.get("/places", async (req,res)=>{
  const {lat,lon,type} = req.query;

  const realType =
    type === "restaurant" ? "catering.restaurant" :
    type === "hotel" ? "accommodation.hotel" :
    type === "hospital" ? "healthcare.hospital" :
    type === "fuel" ? "service.vehicle.fuel" :
    "tourism.attraction";

  const url =
    `https://api.geoapify.com/v2/places?categories=${realType}&filter=circle:${lon},${lat},5000&apiKey=${GEO}`;

  const r = await fetch(url);
  const d = await r.json();

  res.json(d);
});

app.listen(5000,()=> console.log("Backend running on 5000"));