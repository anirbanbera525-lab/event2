from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from prisma import Prisma
import os
import uvicorn
from contextlib import asynccontextmanager

prisma = Prisma()

@asynccontextmanager
async def lifespan(app: FastAPI):
    await prisma.connect()
    yield
    await prisma.disconnect()

app = FastAPI(title="RentLedger API", lifespan=lifespan)

class PropertyCreate(BaseModel):
    title: str
    description: str
    rent: float
    deposit: float
    landlordId: int

@app.get("/properties")
async def get_properties():
    return await prisma.property.find_many(include={'landlord': True})

@app.post("/properties")
async def create_property(data: PropertyCreate):
    return await prisma.property.create(data={
        "title": data.title,
        "description": data.description,
        "rent": data.rent,
        "deposit": data.deposit,
        "landlordId": data.landlordId
    })

@app.get("/agreements/{id}")
async def get_agreement(id: int):
    agreement = await prisma.rentalagreement.find_unique(where={"id": id})
    if not agreement:
        raise HTTPException(status_code=404, detail="Agreement not found")
    return agreement

class AgreementCreate(BaseModel):
    propertyId: int
    tenantId: int
    contractId: str
    agreementId: int # The on-chain Soroban factory ID

@app.post("/agreements")
async def link_agreement(data: AgreementCreate):
    return await prisma.rentalagreement.create(data={
        "propertyId": data.propertyId,
        "tenantId": data.tenantId,
        "contractId": data.contractId,
        "agreementId": data.agreementId,
        "status": "PENDING"
    })

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
