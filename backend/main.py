"""InternMatch AI - full role-based FastAPI application.
Uses MySQL when DATABASE_URL is configured; SQLite is the local fallback.
"""
from __future__ import annotations
import os, re, io, secrets, hashlib, hmac
from pathlib import Path
from datetime import datetime, timedelta
from typing import Optional, List

from fastapi import FastAPI, Depends, HTTPException, Header, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from pydantic import BaseModel, Field, EmailStr
from sqlalchemy import create_engine, String, Integer, Float, Text, DateTime, ForeignKey, Boolean, JSON, select, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker, Session
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / "backend" / ".env")
FRONTEND_DIR = BASE_DIR / "frontend"
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./internmatch.db")
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg://", 1)
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

class Base(DeclarativeBase): pass
class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(160))
    email: Mapped[str] = mapped_column(String(190), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(300))
    role: Mapped[str] = mapped_column(String(20), index=True)
    status: Mapped[str] = mapped_column(String(30), default="Active")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    profile: Mapped[Optional["Profile"]] = relationship(back_populates="user", uselist=False, cascade="all, delete-orphan")
class Profile(Base):
    __tablename__ = "profiles"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    university: Mapped[str] = mapped_column(String(180), default="")
    department: Mapped[str] = mapped_column(String(180), default="")
    cgpa: Mapped[float] = mapped_column(Float, default=0)
    skills: Mapped[list] = mapped_column(JSON, default=list)
    interests: Mapped[list] = mapped_column(JSON, default=list)
    career_goal: Mapped[str] = mapped_column(String(180), default="")
    resume_name: Mapped[str] = mapped_column(String(255), default="")
    company_name: Mapped[str] = mapped_column(String(180), default="")
    industry: Mapped[str] = mapped_column(String(180), default="")
    website: Mapped[str] = mapped_column(String(255), default="")
    phone: Mapped[str] = mapped_column(String(60), default="")
    address: Mapped[str] = mapped_column(String(255), default="")
    registration_number: Mapped[str] = mapped_column(String(120), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    user: Mapped[User] = relationship(back_populates="profile")
class SessionToken(Base):
    __tablename__ = "sessions"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    token: Mapped[str] = mapped_column(String(150), unique=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    expires_at: Mapped[datetime] = mapped_column(DateTime)
class Internship(Base):
    __tablename__ = "internships"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    company_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(180))
    domain: Mapped[str] = mapped_column(String(100), default="Technology")
    duration: Mapped[str] = mapped_column(String(80), default="3 months")
    location: Mapped[str] = mapped_column(String(100), default="Remote")
    stipend: Mapped[str] = mapped_column(String(100), default="Unpaid")
    min_cgpa: Mapped[float] = mapped_column(Float, default=0)
    required_skills: Mapped[list] = mapped_column(JSON, default=list)
    preferred_skills: Mapped[list] = mapped_column(JSON, default=list)
    deadline: Mapped[str] = mapped_column(String(30), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(30), default="Open")
    hidden: Mapped[bool] = mapped_column(Boolean, default=False)
    posted_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
class Application(Base):
    __tablename__ = "applications"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    internship_id: Mapped[int] = mapped_column(ForeignKey("internships.id"), index=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    status: Mapped[str] = mapped_column(String(40), default="Applied")
    cover_note: Mapped[str] = mapped_column(Text, default="")
    applied_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    match_score: Mapped[float] = mapped_column(Float, default=0)
class Message(Base):
    __tablename__ = "messages"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    sender_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    recipient_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    subject: Mapped[str] = mapped_column(String(180), default="Message")
    body: Mapped[str] = mapped_column(Text)
    read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
class Activity(Base):
    __tablename__ = "activities"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    actor: Mapped[str] = mapped_column(String(180))
    action: Mapped[str] = mapped_column(String(255))
    target: Mapped[str] = mapped_column(String(255), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

Base.metadata.create_all(engine)

def get_db():
    db = SessionLocal()
    try: yield db
    finally: db.close()

def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 180000).hex()
    return f"pbkdf2${salt}${digest}"
def verify_password(password: str, stored: str) -> bool:
    try:
        _, salt, digest = stored.split("$", 2)
        check = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 180000).hex()
        return hmac.compare_digest(check, digest)
    except Exception: return False

def log(db: Session, actor: str, action: str, target: str=""):
    db.add(Activity(actor=actor, action=action, target=target))


def seed_admin():
    db = SessionLocal()
    try:
        email = os.getenv("ADMIN_EMAIL", "admin@internmatch.ai").lower()
        password = os.getenv("ADMIN_PASSWORD", "Admin@12345")

        admin = db.scalar(select(User).where(User.email == email))

        if admin:
            admin.password_hash = hash_password(password)
            admin.role = "admin"
            admin.status = "Active"
        else:
            admin = User(
                name="System Administrator",
                email=email,
                password_hash=hash_password(password),
                role="admin",
                status="Active"
            )
            db.add(admin)

        db.commit()
    finally:
        db.close()

seed_admin()


app=FastAPI(title="InternMatch AI API", version="3.0.0", description="Role-based internship platform with TF-IDF recommendations and resume parsing.")
app.add_middleware(CORSMiddleware, allow_origins=[x.strip() for x in os.getenv("CORS_ORIGINS", "*").split(",")], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

class RegisterStudent(BaseModel):
    name: str = Field(min_length=2, max_length=160); email: str; password: str = Field(min_length=8)
    university: str; department: str; cgpa: float = Field(ge=0, le=4); skills: list[str]=[]; interests: list[str]=[]; careerGoal: str=""
class RegisterCompany(BaseModel):
    contactName: str; companyName: str; email: str; password: str=Field(min_length=8); industry: str; website: str=""; phone: str=""; address: str=""; registrationNumber: str=""; description: str=""
class LoginBody(BaseModel): email: str; password: str; role: str
class InternshipBody(BaseModel): title: str; domain: str="Technology"; duration: str="3 months"; location: str="Remote"; stipend: str="Unpaid"; minCgpa: float=0; requiredSkills: list[str]=[]; preferredSkills: list[str]=[]; deadline: str=""; description: str=""
class ApplyBody(BaseModel): coverNote: str=""; matchScore: float=0
class StatusBody(BaseModel): status: str
class RejectBody(BaseModel): reason: str="Does not meet verification requirements"
class MessageBody(BaseModel): recipientId: int; subject: str; body: str
class ProfileBody(BaseModel): university: str=""; department: str=""; cgpa: float=0; skills: list[str]=[]; interests: list[str]=[]; careerGoal: str=""
class CompanyProfileBody(BaseModel): companyName: str; industry: str=""; website: str=""; phone: str=""; address: str=""; registrationNumber: str=""; description: str=""

@app.get("/api/health")
def health(): return {"ok":True,"service":"InternMatch AI","database":"connected","engine":"TF-IDF + cosine similarity","version":"3.0.0"}

def public_user(u: User):
    p=u.profile
    return {"id":u.id,"name":u.name,"email":u.email,"role":u.role,"status":u.status,"profile":({"university":p.university,"department":p.department,"cgpa":p.cgpa,"skills":p.skills or [],"interests":p.interests or [],"careerGoal":p.career_goal,"resumeName":p.resume_name,"companyName":p.company_name,"industry":p.industry,"website":p.website,"phone":p.phone,"address":p.address,"registrationNumber":p.registration_number,"description":p.description} if p else {})}
def current_user(authorization: Optional[str]=Header(None), db: Session=Depends(get_db)):
    if not authorization or not authorization.lower().startswith("bearer "): raise HTTPException(401,"Please sign in.")
    token=authorization.split(" ",1)[1]
    row=db.scalar(select(SessionToken).where(SessionToken.token==token))
    if not row or row.expires_at < datetime.utcnow(): raise HTTPException(401,"Session expired. Please sign in again.")
    user=db.get(User,row.user_id)
    if not user or user.status in {"Suspended","Rejected"}: raise HTTPException(403,"This account is not active.")
    return user

def require_role(user: User, *roles):
    if user.role not in roles: raise HTTPException(403,"You do not have permission to perform this action.")

@app.post("/api/auth/register/student")
def register_student(payload:RegisterStudent, db:Session=Depends(get_db)):
    email=payload.email.strip().lower()
    if db.scalar(select(User).where(User.email==email)): raise HTTPException(409,"An account with this email already exists.")
    u=User(name=payload.name.strip(),email=email,password_hash=hash_password(payload.password),role="student",status="Active")
    u.profile=Profile(university=payload.university,department=payload.department,cgpa=payload.cgpa,skills=payload.skills,interests=payload.interests,career_goal=payload.careerGoal)
    db.add(u); db.flush(); log(db,u.name,"Registered student account",u.email); db.commit()
    return {"message":"Student account created. You can now sign in.","user":public_user(u)}
@app.post("/api/auth/register/company")
def register_company(payload:RegisterCompany, db:Session=Depends(get_db)):
    email=payload.email.strip().lower()
    if db.scalar(select(User).where(User.email==email)): raise HTTPException(409,"An account with this email already exists.")
    u=User(name=payload.contactName.strip(),email=email,password_hash=hash_password(payload.password),role="company",status="Pending")
    u.profile=Profile(company_name=payload.companyName,industry=payload.industry,website=payload.website,phone=payload.phone,address=payload.address,registration_number=payload.registrationNumber,description=payload.description)
    db.add(u); db.flush(); log(db,u.name,"Submitted company registration (Pending)",payload.companyName); db.commit()
    return {"message":"Company registration submitted. Your account is pending admin verification. Internship posting is disabled until approval."}
@app.post("/api/auth/login")
def login(payload:LoginBody, db:Session=Depends(get_db)):
    u=db.scalar(select(User).where(User.email==payload.email.strip().lower()))
    if not u or not verify_password(payload.password,u.password_hash) or u.role!=payload.role: raise HTTPException(401,"Invalid email, password, or account type.")
    if u.status in {"Suspended", "Rejected"}: raise HTTPException(403,f"Your account status is {u.status.lower()}. Contact the administrator.")
    token=secrets.token_urlsafe(40); db.add(SessionToken(token=token,user_id=u.id,expires_at=datetime.utcnow()+timedelta(days=7))); log(db,u.name,"Signed in",u.role); db.commit()
    return {"accessToken":token,"user":public_user(u)}
@app.post("/api/auth/logout")
def logout(authorization:Optional[str]=Header(None),db:Session=Depends(get_db)):
    if authorization and authorization.lower().startswith("bearer "):
        row=db.scalar(select(SessionToken).where(SessionToken.token==authorization.split(" ",1)[1]))
        if row: db.delete(row); db.commit()
    return {"message":"Signed out."}
@app.get("/api/auth/me")
def me(user:User=Depends(current_user)): return public_user(user)

@app.get("/api/dashboard")
def dashboard(user:User=Depends(current_user),db:Session=Depends(get_db)):
    jobs=db.scalars(select(Internship).order_by(Internship.posted_at.desc())).all()
    apps=db.scalars(select(Application).order_by(Application.applied_at.desc())).all()
    if user.role=="student":
        mine=[a for a in apps if a.student_id==user.id]
        return {"stats":{"internships":len([j for j in jobs if j.status=="Open" and not j.hidden]),"applications":len(mine),"shortlisted":len([a for a in mine if a.status in ["Shortlisted","Interview scheduled"]]),"profileStrength":min(100,35+len(user.profile.skills or [])*7+(20 if user.profile.resume_name else 0))},"applications":[application_json(a,db) for a in mine[:6]],"internships":[internship_json(j,db) for j in jobs if j.status=="Open" and not j.hidden][:6]}
    if user.role=="company":
        own=[j for j in jobs if j.company_id==user.id]; own_apps=[a for a in apps if any(j.id==a.internship_id for j in own)]
        return {"stats":{"internships":len(own),"open":len([j for j in own if j.status=="Open"]),"applicants":len(own_apps),"shortlisted":len([a for a in own_apps if a.status in ["Shortlisted","Interview scheduled"]])},"internships":[internship_json(j,db) for j in own],"applications":[application_json(a,db) for a in own_apps[:10]]}
    users=db.scalars(select(User)).all()
    return {"stats":{"students":len([x for x in users if x.role=="student"]),"companies":len([x for x in users if x.role=="company"]),"pendingCompanies":len([x for x in users if x.role=="company" and x.status=="Pending"]),"internships":len(jobs),"applications":len(apps)},"activities":[{"actor":a.actor,"action":a.action,"target":a.target,"createdAt":a.created_at.isoformat()} for a in db.scalars(select(Activity).order_by(Activity.created_at.desc()).limit(12)).all()]}

def internship_json(j:Internship,db:Session):
    c=db.get(User,j.company_id); return {"id":j.id,"companyId":j.company_id,"companyName":c.profile.company_name if c and c.profile else (c.name if c else "Company"),"title":j.title,"domain":j.domain,"duration":j.duration,"location":j.location,"stipend":j.stipend,"minCgpa":j.min_cgpa,"requiredSkills":j.required_skills or [],"preferredSkills":j.preferred_skills or [],"deadline":j.deadline,"description":j.description,"status":j.status,"hidden":j.hidden,"postedAt":j.posted_at.isoformat()}
def application_json(a:Application,db:Session):
    j=db.get(Internship,a.internship_id); s=db.get(User,a.student_id)
    return {"id":a.id,"internshipId":a.internship_id,"studentId":a.student_id,"studentName":s.name if s else "Student","studentEmail":s.email if s else "","companyId":j.company_id if j else None,"title":j.title if j else "Internship","companyName":(db.get(User,j.company_id).profile.company_name if j and db.get(User,j.company_id).profile else "Company") if j else "Company","status":a.status,"coverNote":a.cover_note,"appliedAt":a.applied_at.isoformat(),"updatedAt":a.updated_at.isoformat(),"matchScore":a.match_score}

@app.get("/api/internships")
def list_internships(q:str="",db:Session=Depends(get_db),user:User=Depends(current_user)):
    rows=db.scalars(select(Internship).order_by(Internship.posted_at.desc())).all()
    if user.role=="student": rows=[j for j in rows if j.status=="Open" and not j.hidden and db.get(User,j.company_id).status=="Active"]
    elif user.role=="company": rows=[j for j in rows if j.company_id==user.id]
    if q: rows=[j for j in rows if q.lower() in (j.title+" "+j.domain+" "+j.description+" "+" ".join(j.required_skills or [])).lower()]
    return [internship_json(j,db) for j in rows]
@app.post("/api/internships")
def create_internship(payload:InternshipBody,user:User=Depends(current_user),db:Session=Depends(get_db)):
    require_role(user,"company")
    if user.status!="Active": raise HTTPException(403,"Only admin-approved companies can post internships.")
    j=Internship(company_id=user.id,title=payload.title,domain=payload.domain,duration=payload.duration,location=payload.location,stipend=payload.stipend,min_cgpa=payload.minCgpa,required_skills=payload.requiredSkills,preferred_skills=payload.preferredSkills,deadline=payload.deadline,description=payload.description)
    db.add(j); log(db,user.name,"Published internship",payload.title); db.commit(); db.refresh(j); return internship_json(j,db)
@app.patch("/api/internships/{job_id}/status")
def update_job(job_id:int,payload:StatusBody,user:User=Depends(current_user),db:Session=Depends(get_db)):
    j=db.get(Internship,job_id)
    if not j: raise HTTPException(404,"Internship not found")
    if user.role=="company" and j.company_id!=user.id: raise HTTPException(403,"Not your internship")
    require_role(user,"company","admin")
    if payload.status not in ["Open","Closed"]: raise HTTPException(400,"Invalid status")
    j.status=payload.status; db.commit(); return internship_json(j,db)
@app.post("/api/internships/{job_id}/apply")
def apply(job_id:int,payload:ApplyBody,user:User=Depends(current_user),db:Session=Depends(get_db)):
    require_role(user,"student"); j=db.get(Internship,job_id)
    if not j or j.status!="Open" or j.hidden: raise HTTPException(404,"This internship is not available")
    if user.profile.cgpa < j.min_cgpa: raise HTTPException(400,"Your CGPA does not meet this internship's minimum requirement.")
    if db.scalar(select(Application).where(Application.internship_id==job_id,Application.student_id==user.id)): raise HTTPException(409,"You have already applied.")
    a=Application(internship_id=job_id,student_id=user.id,cover_note=payload.coverNote,match_score=payload.matchScore); db.add(a); log(db,user.name,"Applied for internship",j.title); db.commit(); db.refresh(a); return application_json(a,db)
@app.get("/api/applications")
def list_applications(user:User=Depends(current_user),db:Session=Depends(get_db)):
    rows=db.scalars(select(Application).order_by(Application.applied_at.desc())).all()
    if user.role=="student": rows=[a for a in rows if a.student_id==user.id]
    elif user.role=="company": rows=[a for a in rows if (db.get(Internship,a.internship_id) and db.get(Internship,a.internship_id).company_id==user.id)]
    return [application_json(a,db) for a in rows]
@app.patch("/api/applications/{app_id}/status")
def set_application_status(app_id:int,payload:StatusBody,user:User=Depends(current_user),db:Session=Depends(get_db)):
    require_role(user,"company","admin"); a=db.get(Application,app_id)
    if not a: raise HTTPException(404,"Application not found")
    j=db.get(Internship,a.internship_id)
    if user.role=="company" and j.company_id!=user.id: raise HTTPException(403,"Not your applicant")
    if payload.status not in ["Under review","Shortlisted","Interview scheduled","Selected","Rejected"]: raise HTTPException(400,"Invalid application status")
    a.status=payload.status; a.updated_at=datetime.utcnow(); log(db,user.name,f"Updated application to {a.status}",str(app_id)); db.commit(); return application_json(a,db)

@app.get("/api/admin/users")
def admin_users(user:User=Depends(current_user),db:Session=Depends(get_db)):
    require_role(user,"admin"); return [public_user(u) for u in db.scalars(select(User).order_by(User.created_at.desc())).all()]
@app.patch("/api/admin/companies/{company_id}/decision")
def company_decision(company_id:int,approved:bool,payload:RejectBody=RejectBody(),user:User=Depends(current_user),db:Session=Depends(get_db)):
    require_role(user,"admin"); c=db.get(User,company_id)
    if not c or c.role!="company": raise HTTPException(404,"Company not found")
    c.status="Active" if approved else "Rejected"; log(db,user.name,"Approved company" if approved else "Rejected company",c.profile.company_name if c.profile else c.name); db.commit(); return public_user(c)
@app.patch("/api/admin/users/{user_id}/status")
def admin_user_status(user_id:int,payload:StatusBody,user:User=Depends(current_user),db:Session=Depends(get_db)):
    require_role(user,"admin"); target=db.get(User,user_id)
    if not target or target.role=="admin": raise HTTPException(404,"Account not found")
    if payload.status not in ["Active","Suspended"]: raise HTTPException(400,"Invalid status")
    target.status=payload.status; db.commit(); return public_user(target)
@app.delete("/api/admin/internships/{job_id}")
def admin_delete_job(job_id:int,user:User=Depends(current_user),db:Session=Depends(get_db)):
    require_role(user,"admin"); j=db.get(Internship,job_id)
    if not j: raise HTTPException(404,"Internship not found")
    db.query(Application).filter(Application.internship_id==job_id).delete(); db.delete(j); db.commit(); return {"message":"Internship removed"}

@app.put("/api/student/profile")
def update_student_profile(payload:ProfileBody,user:User=Depends(current_user),db:Session=Depends(get_db)):
    require_role(user,"student"); p=user.profile; p.university=payload.university;p.department=payload.department;p.cgpa=payload.cgpa;p.skills=payload.skills;p.interests=payload.interests;p.career_goal=payload.careerGoal;db.commit();return public_user(user)

@app.put("/api/company/profile")
def update_company_profile(payload:CompanyProfileBody,user:User=Depends(current_user),db:Session=Depends(get_db)):
    require_role(user,"company")
    p=user.profile
    p.company_name=payload.companyName; p.industry=payload.industry; p.website=payload.website; p.phone=payload.phone; p.address=payload.address; p.registration_number=payload.registrationNumber; p.description=payload.description
    db.commit(); return public_user(user)

@app.post("/api/messages")
def send_message(payload:MessageBody,user:User=Depends(current_user),db:Session=Depends(get_db)):
    recipient=db.get(User,payload.recipientId)
    if not recipient: raise HTTPException(404,"Recipient not found")
    if not ((user.role=="student" and recipient.role=="company" and recipient.status=="Active") or (user.role=="company" and recipient.role=="student" and user.status=="Active")):
        raise HTTPException(403,"Messaging is available between students and approved companies.")
    m=Message(sender_id=user.id,recipient_id=recipient.id,subject=payload.subject,body=payload.body);db.add(m);db.commit();return {"message":"Message sent"}
@app.get("/api/messages")
def messages(user:User=Depends(current_user),db:Session=Depends(get_db)):
    rows=db.scalars(select(Message).where((Message.sender_id==user.id)|(Message.recipient_id==user.id)).order_by(Message.created_at.desc())).all()
    return [{"id":m.id,"senderId":m.sender_id,"recipientId":m.recipient_id,"senderName":db.get(User,m.sender_id).name,"recipientName":db.get(User,m.recipient_id).name,"subject":m.subject,"body":m.body,"read":m.read,"createdAt":m.created_at.isoformat()} for m in rows]

SKILL_VOCABULARY={"python":["python"],"java":["java"],"javascript":["javascript","js"],"typescript":["typescript"],"html":["html","html5"],"css":["css","css3"],"bootstrap":["bootstrap"],"react":["react"],"fastapi":["fastapi"],"django":["django"],"sql":["sql","mysql","postgresql"],"machine learning":["machine learning","ml"],"deep learning":["deep learning"],"nlp":["nlp","natural language processing"],"scikit-learn":["scikit-learn","sklearn"],"pandas":["pandas"],"numpy":["numpy"],"tensorflow":["tensorflow"],"pytorch":["pytorch"],"data analysis":["data analysis","data analytics"],"power bi":["power bi"],"git":["git","github"],"docker":["docker"],"communication":["communication"],"teamwork":["teamwork"]}
def extract_skills(text:str):
    low=re.sub(r"\s+"," ",text.lower()); out=[]
    for skill,aliases in SKILL_VOCABULARY.items():
        if any(re.search(r"(?<![a-z0-9+#.])"+re.escape(a)+r"(?![a-z0-9+#.])",low) for a in aliases): out.append(skill)
    return sorted(out)
@app.post("/api/resume/parse")
async def parse_resume(file:UploadFile=File(...),user:User=Depends(current_user),db:Session=Depends(get_db)):
    raw=await file.read()
    if len(raw)>5*1024*1024: raise HTTPException(413,"Resume must be 5 MB or smaller")
    ext=Path(file.filename or "").suffix.lower(); text=""
    try:
        if ext==".pdf":
            import fitz
            with fitz.open(stream=raw,filetype="pdf") as pdf: text="\n".join(p.get_text() for p in pdf)
        elif ext==".docx":
            from docx import Document
            doc=Document(io.BytesIO(raw));text="\n".join(p.text for p in doc.paragraphs)
        elif ext in [".txt",".md"]: text=raw.decode("utf-8",errors="replace")
        else: raise HTTPException(400,"Upload PDF, DOCX, TXT or MD")
    except HTTPException: raise
    except Exception as e: raise HTTPException(400,f"Unable to read resume: {e}")
    skills=extract_skills(text)
    if user.role=="student" and user.profile: user.profile.resume_name=file.filename or "resume";user.profile.skills=sorted(set((user.profile.skills or [])+skills));db.commit()
    return {"fileName":file.filename,"extractedSkills":skills,"suggestedCareerGoal":"Machine Learning / Data Science" if any(x in skills for x in ["machine learning","pandas","scikit-learn","tensorflow","pytorch"]) else "Software Development","cvFeedback":["Check extracted skills and update your profile.","Add measurable project outcomes and relevant experience."],"method":"PDF/DOCX/TXT extraction + curated skill taxonomy"}
class MatchRequest(BaseModel): skills:list[str]=[]; interests:list[str]=[]; careerGoal:str=""; internships:list[dict]=[]
def score_matches(skills,interests,goal,jobs):
    docs=[]
    for j in jobs: docs.append(" ".join([str(j.get("title", "")),str(j.get("domain", "")),str(j.get("description", ""))," ".join(j.get("requiredSkills",[]) or [])," ".join(j.get("preferredSkills",[]) or [])]))
    profile=" ".join(skills+interests+[goal])
    corpus=[profile]+docs
    if len(docs)==0:return []
    try: matrix=TfidfVectorizer(ngram_range=(1,2),stop_words="english").fit_transform(corpus); sims=cosine_similarity(matrix[0:1],matrix[1:]).flatten()
    except ValueError: sims=[0]*len(docs)
    result=[]
    for j,sim in zip(jobs,sims):
        req=[str(x) for x in j.get("requiredSkills",[])];matched=[x for x in req if x.lower() in [s.lower() for s in skills]];missing=[x for x in req if x not in matched];coverage=len(matched)/max(1,len(req));score=round(100*(.7*coverage+.3*float(sim)))
        result.append({**j,"matchScore":score,"matchedSkills":matched,"missingSkills":missing,"matchExplanation":f"{len(matched)} of {len(req)} required skills matched; text similarity contributes to the ranking."})
    return sorted(result,key=lambda x:x["matchScore"],reverse=True)
@app.post("/api/recommendations/match")
def recommendations(payload:MatchRequest,user:User=Depends(current_user),db:Session=Depends(get_db)):
    require_role(user,"student"); jobs=payload.internships
    if not jobs:
        jobs=[internship_json(j,db) for j in db.scalars(select(Internship).where(Internship.status=="Open",Internship.hidden==False)).all() if db.get(User,j.company_id).status=="Active"]
    return {"recommendations":score_matches(payload.skills,payload.interests,payload.careerGoal,jobs),"engine":"TF-IDF cosine similarity + 70% explicit skill coverage"}

if FRONTEND_DIR.exists():
    app.mount("/static",StaticFiles(directory=FRONTEND_DIR),name="static")
    @app.get("/{full_path:path}")
    def frontend(full_path:str):
        if full_path.startswith("api/"): raise HTTPException(404,"API route not found")
        return FileResponse(FRONTEND_DIR/"index.html")
