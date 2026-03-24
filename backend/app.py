from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from enum import Enum
import parser 

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ReturnStatus(Enum):
    SUCCESS = "SUCCESS",
    FAIL = "FAIL"

@app.get("/")
async def root():
    return {"message": "Hello World"}

@app.get("/get_xml_data")
async def get_xml_data():
    data = {}

    game_data = parser.get_events("./test.xml")

    data["passes"] = game_data["passes"]
    data["players"] = game_data["players"]
    data["home_players"] = game_data['home_players']
    data['away_players'] = game_data['away_players']
    data["home_team"] = game_data["home_team"]
    data["away_team"] = game_data["away_team"]
    data["status"] = ReturnStatus.SUCCESS
    return data
