"""JSON API for the IPL win predictor (used by the cricket betting odds engine).

The Streamlit app (app.py) is a UI only; this exposes the same model over HTTP:

    uvicorn api:app --host 0.0.0.0 --port 8000

POST /predict
    {"batting_team": "Mumbai Indians", "bowling_team": "Chennai Super Kings",
     "city": "Mumbai", "target": 180, "score": 95, "balls_bowled": 66, "wickets_out": 3}
 -> {"batting_team_win": 0.41, "bowling_team_win": 0.59}

Only valid for a T20 second-innings chase between the teams/cities below.
"""
import pickle
from pathlib import Path

import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

TEAMS = [
    'Sunrisers Hyderabad', 'Mumbai Indians', 'Royal Challengers Bangalore', 'Kolkata Knight Riders',
    'Kings XI Punjab', 'Chennai Super Kings', 'Rajasthan Royals', 'Delhi Capitals',
]

CITIES = [
    'Hyderabad', 'Bangalore', 'Mumbai', 'Indore', 'Kolkata', 'Delhi', 'Chandigarh', 'Jaipur', 'Chennai',
    'Cape Town', 'Port Elizabeth', 'Durban', 'Centurion', 'East London', 'Johannesburg', 'Kimberley',
    'Bloemfontein', 'Ahmedabad', 'Cuttack', 'Nagpur', 'Dharamsala', 'Visakhapatnam', 'Pune', 'Raipur',
    'Ranchi', 'Abu Dhabi', 'Sharjah', 'Mohali', 'Bengaluru',
]

with open(Path(__file__).with_name('pipe.pkl'), 'rb') as f:
    pipe = pickle.load(f)

app = FastAPI(title='IPL Win Predictor API')


class PredictRequest(BaseModel):
    batting_team: str
    bowling_team: str
    city: str
    target: int = Field(gt=0)
    score: int = Field(ge=0)
    balls_bowled: int = Field(ge=1, le=119)
    wickets_out: int = Field(ge=0, le=9)


@app.get('/health')
def health():
    return {'status': 'ok'}


@app.post('/predict')
def predict(req: PredictRequest):
    if req.batting_team not in TEAMS or req.bowling_team not in TEAMS or req.batting_team == req.bowling_team:
        raise HTTPException(422, 'Unsupported teams')
    if req.city not in CITIES:
        raise HTTPException(422, 'Unsupported city')
    runs_left = req.target - req.score
    if runs_left <= 0:
        raise HTTPException(422, 'Target already reached')

    balls_left = 120 - req.balls_bowled
    # Same feature engineering as app.py
    input_df = pd.DataFrame({
        'batting_team': [req.batting_team],
        'bowling_team': [req.bowling_team],
        'city': [req.city],
        'runs_left': [runs_left],
        'balls_left': [balls_left],
        'wickets': [10 - req.wickets_out],
        'total_runs_x': [req.target],
        'crr': [req.score * 6 / req.balls_bowled],
        'rrr': [runs_left * 6 / balls_left],
    })
    loss, win = pipe.predict_proba(input_df)[0]
    return {'batting_team_win': float(win), 'bowling_team_win': float(loss)}
