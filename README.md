to run:
```
// backend 
// from root
cd backend
python3 -m venv venv
source ./venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload

// frontend
// from root
cd frontend
npm install
npm run dev
```

currently data set is running off of `backend/test.xml`
