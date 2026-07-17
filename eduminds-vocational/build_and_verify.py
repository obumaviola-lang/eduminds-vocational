import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
import google.generativeai as genai

# Load your new .env credentials
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
GEMINI_KEY = os.getenv("GEMINI_API_KEY")

def verify_and_generate(skill="Solar Panel Installation"):
    print(f"--- Starting EduMinds System Check ---")
    
    # PART 1: Database Check
    try:
        engine = create_engine(DATABASE_URL)
        connection = engine.connect()
        print("✅ Success: Connected to Azure PostgreSQL.")
        connection.close()
    except Exception as e:
        print(f"❌ Database Error: {e}")
        return

    # PART 2: AI Roadmap Generation
    print(f"\n--- Generating 'Learning Architect' Roadmap for: {skill} ---")
    try:
        genai.configure(api_key=GEMINI_KEY)
        model = genai.GenerativeModel('gemini-pro')
        
        prompt = f"As the EduMinds Learning Architect, create a professional 4-week vocational roadmap for {skill}. Format as JSON with week-by-week tasks."
        
        response = model.generate_content(prompt)
        print("✅ Success: AI roadmap generated.")
        print("\n--- PREVIEW ---")
        print(response.text[:500] + "...") 
    except Exception as e:
        print(f"❌ AI Error: {e}")

if __name__ == "__main__":
    verify_and_generate()
