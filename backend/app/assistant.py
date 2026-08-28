"""
assistant.py — LangChain RAG engine for UrbanCool AI.
Loads knowledge base text files into a Chroma vector store and answers
urban planning queries using Gemini as the LLM.
Falls back to keyword-based answers if GEMINI_API_KEY is not set.
"""
import os
import pathlib
from dotenv import load_dotenv

load_dotenv()

KNOWLEDGE_BASE_DIR = pathlib.Path(__file__).parent.parent / "knowledge_base"
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# ── Lazy-loaded RAG chain ────────────────────────────────────────────────────
_chain = None


def _build_chain():
    """Build and cache the LangChain RAG retrieval chain."""
    global _chain
    if _chain is not None:
        return _chain

    try:
        from langchain_community.document_loaders import TextLoader
        from langchain.text_splitter import RecursiveCharacterTextSplitter
        from langchain_community.vectorstores import Chroma
        from langchain_google_genai import GoogleGenerativeAIEmbeddings, ChatGoogleGenerativeAI
        from langchain.chains import RetrievalQA

        if not GEMINI_API_KEY:
            raise ValueError("No GEMINI_API_KEY set — using fallback mode.")

        # Load all .txt files from knowledge_base/
        docs = []
        for txt_file in KNOWLEDGE_BASE_DIR.glob("*.txt"):
            loader = TextLoader(str(txt_file), encoding="utf-8")
            docs.extend(loader.load())

        splitter = RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=100)
        chunks = splitter.split_documents(docs)

        embeddings = GoogleGenerativeAIEmbeddings(
            model="models/embedding-001",
            google_api_key=GEMINI_API_KEY,
        )
        vectorstore = Chroma.from_documents(chunks, embeddings, persist_directory="./chroma_db")

        llm = ChatGoogleGenerativeAI(
            model="gemini-1.5-flash",
            google_api_key=GEMINI_API_KEY,
            temperature=0.3,
        )

        _chain = RetrievalQA.from_chain_type(
            llm=llm,
            retriever=vectorstore.as_retriever(search_kwargs={"k": 3}),
            return_source_documents=False,
        )
        print("[RAG] LangChain chain ready.")
        return _chain

    except Exception as e:
        print(f"[RAG] Chain build failed: {e}. Falling back to keyword mode.")
        return None


# ── Keyword fallback responses ───────────────────────────────────────────────
FALLBACK_RESPONSES = {
    "cool roof": (
        "The Hyderabad Cool Roofs Initiative targets SRI ≥ 78 roofing for all new commercial buildings. "
        "A 10% increase in cool roof coverage reduces LST by 0.5–2.1°C. "
        "TSUDA offers 40% capital subsidy for residential retrofits in Gachibowli and Madhapur."
    ),
    "vegetation": (
        "A 10% increase in urban vegetation cover (NDVI improvement ~0.05) reduces LST by 0.8–1.5°C. "
        "Native species like Pongamia, Neem, and Rain Tree are recommended for Hyderabad. "
        "Target: increase Gachibowli NDVI from 0.12 to 0.30 by 2026."
    ),
    "water": (
        "Restoring Hyderabad's Cheruvus (lakes) reduces surrounding LST by 0.9°C per 10 hectares restored. "
        "Durgam Cheruvu near Gachibowli is a critical natural heat sink. "
        "Water bodies cool via evaporative cooling: ~28 W/m² per 1 mm/day evapotranspiration."
    ),
    "gachibowli": (
        "Gachibowli is Hyderabad's highest-priority heat zone. Peak LST: 46.2°C in May. "
        "Current albedo: 0.15 (target 0.65 by 2026). Vegetation cover: 12% (target 30%). "
        "Recommended: Cool roof retrofit + Durgam Cheruvu buffer zone restoration."
    ),
    "madhapur": (
        "Madhapur (HITEC City) peaks at 45.8°C. Dense commercial-residential mix. "
        "Yousufguda lake restoration (10 ha) would cool the area by ~0.9°C. "
        "Mandatory rooftop gardens recommended for flat roofs > 200 sq.m."
    ),
    "coefficient": (
        "UrbanCool AI uses: ΔT = -(0.08×ΔVeg%) -(0.05×ΔAlbedo%) -(0.03×ΔWater%). "
        "Calibrated from MODIS satellite data and IIT Hyderabad 2023 regression study. "
        "Maximum realistic cooling with full intervention: ~5–6°C reduction."
    ),
}


def ask_assistant(query: str, zone_name: str = None) -> str:
    """
    Route query through LangChain RAG chain, or keyword fallback.
    Prepends zone context if provided.
    """
    context_query = f"[Zone: {zone_name}] {query}" if zone_name else query

    chain = _build_chain()
    if chain:
        try:
            result = chain.invoke({"query": context_query})
            return result.get("result", "I could not find relevant information.")
        except Exception as e:
            print(f"[RAG] Query failed: {e}")

    # Keyword fallback
    q_lower = query.lower()
    for keyword, response in FALLBACK_RESPONSES.items():
        if keyword in q_lower:
            return response

    return (
        "UrbanCool AI suggests combining cool roofs (target albedo 0.65), urban greening "
        "(NDVI target 0.30), and lake restoration for maximum heat mitigation. "
        "The physics model estimates up to 5-6°C LST reduction with full intervention."
    )
