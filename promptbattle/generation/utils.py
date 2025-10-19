import requests
import time
from promptbattle.settings import HF_API_KEY, HF_API_SECRET

# add config file

RES_URL = "https://platform.higgsfield.ai/v1/job-sets"

HEADERS = {
    "hf-api-key": HF_API_KEY,
    "hf-secret" : HF_API_SECRET
}


def generate_image(prompt):
    payload = {
    "params": {
        "prompt": prompt,
        "quality": "basic",
        "aspect_ratio": "4:3",
        "input_images": []
    }
    }
    response = requests.post(f"https://platform.higgsfield.ai/v1/text2image/seedream", json=payload, headers=HEADERS)
    response.raise_for_status()
    job_set = response.json()
    job_set_id = job_set.get("job_set_id") or job_set.get("id")
    return job_set_id

def generate_video(prompt, model="minimax-t2v"):
    payload = {
        
        "params": {
          "prompt": prompt,
          "duration": 6,
          "resolution": "768",
          "enable_prompt_optimizier": True
        }
    }
    response = requests.post(f"https://platform.higgsfield.ai/generate/minimax-t2v", json=payload, headers=HEADERS)
    response.raise_for_status()
    job_set = response.json()
    job_set_id = job_set.get("job_set_id") or job_set.get("id")
    return job_set_id

def check_job_status(job_set_id, max_retries=30, interval=15):

    for attempt in range(max_retries):
        try:
            image_url = f"{RES_URL}/{job_set_id}"
            img_response = requests.get(image_url, headers=HEADERS)
            img_response.raise_for_status()
            img_data = img_response.json()
            jobs = img_data.get("jobs", [])[0]
            url = jobs['results']['raw']['url']
            return url
        except Exception as e:
            print(f"Processing...{attempt}")
        time.sleep(interval)
    return None

