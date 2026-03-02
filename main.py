import os
import logging
from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, Field
from groq import AsyncGroq
from dotenv import load_dotenv
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

try:
    groq_api_key = os.getenv("GROQ_API_KEY")
    if not groq_api_key:
        raise ValueError("GROQ_API_KEY is not set")
except Exception as e:
    logger.error(f"Failed to load environment variables: {e}")
    raise Exception("Failed to load environment variables")

client = AsyncGroq(api_key=groq_api_key)

class CodeRequest(BaseModel):
    code: str = Field(..., min_length=10, max_length=10000)  # Add max length validation

@app.post("/api/review")
async def review_code(request: CodeRequest):
    try:
        chat_completion = await client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a Senior Full-Stack Developer. Review the provided code. "
                        "First, identify the language. Then, review it for bugs and "
                        "performance. Do NOT translate it to another language unless explicitly asked."
                    )
                },
                {
                    "role": "user",
                    "content": f"Code to review:\n{request.code}",
                }
            ],
            model="llama-3.3-70b-versatile",
        )
        
        result = chat_completion.choices[0].message.content
        if not result:
            raise ValueError("Empty response from AI")
            
        return {"review": result}

    except ValueError as ve:
        logger.error(f"Validation error: {ve}")
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(ve))
    except Exception as e:
        logger.error(f"Server error: {e}")
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="AI Service is currently unavailable")