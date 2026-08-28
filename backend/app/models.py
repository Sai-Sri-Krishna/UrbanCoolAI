"""
models.py — SQLAlchemy ORM models and seeder for UrbanCool AI.
Defines the Zone schema and seeds initial Hyderabad neighbourhood data.
"""
from sqlalchemy import create_engine, Column, Integer, String, Float
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = "sqlite:///./urbancool.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class Zone(Base):
    __tablename__ = "zones"
    id                = Column(Integer, primary_key=True, index=True)
    name              = Column(String, unique=True, index=True, nullable=False)
    base_lst          = Column(Float, nullable=False)
    current_lst       = Column(Float, nullable=False)
    vegetation_cover  = Column(Float, default=0.0)
    albedo_coefficient= Column(Float, default=0.15)
    water_body_area   = Column(Float, default=0.0)
    building_density  = Column(Float, default=70.0)
    lat               = Column(Float, nullable=False)
    lng               = Column(Float, nullable=False)


SEED_DATA = [
    {"name":"Gachibowli",  "base_lst":46.2,"current_lst":46.2,"vegetation_cover":12.0,"albedo_coefficient":0.15,"water_body_area":5.0, "building_density":78.0,"lat":17.4401,"lng":78.3489},
    {"name":"Madhapur",    "base_lst":45.8,"current_lst":45.8,"vegetation_cover":11.0,"albedo_coefficient":0.14,"water_body_area":3.0, "building_density":82.0,"lat":17.4504,"lng":78.3908},
    {"name":"Kukatpally",  "base_lst":44.5,"current_lst":44.5,"vegetation_cover":18.0,"albedo_coefficient":0.17,"water_body_area":7.0, "building_density":72.0,"lat":17.4948,"lng":78.3996},
    {"name":"Secunderabad","base_lst":42.1,"current_lst":42.1,"vegetation_cover":28.0,"albedo_coefficient":0.22,"water_body_area":12.0,"building_density":60.0,"lat":17.4399,"lng":78.4983},
]


def init_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(Zone).count() == 0:
            for d in SEED_DATA:
                db.add(Zone(**d))
            db.commit()
            print(f"[DB] Seeded {len(SEED_DATA)} zones.")
        else:
            print("[DB] Already seeded.")
    finally:
        db.close()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
