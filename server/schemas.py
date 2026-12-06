"""Skema Pydantic untuk Kontrak I/O REST API NalarHukum.
"""

from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

# ==================== Predict Schemas ====================

class PredictRequest(BaseModel):
    text: str = Field(..., description="Naskah dokumen putusan atau riwayat dakwaan")
    tuntutan_bulan: Optional[float] = Field(None, description="Durasi tuntutan jaksa dalam bulan (opsional)")
    tuntutan_text: Optional[str] = Field(None, description="Teks naskah tuntutan (opsional)")
    options: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Opsi tambahan inferensi")

class FeatureAttribution(BaseModel):
    name: str
    delta: float
    kind: str = "ensemble"  # base | agg | mit | len | tuntutan | ensemble

class PredictResponse(BaseModel):
    months: float
    low: float
    high: float
    margin: float
    confidence: int
    crimeType: Optional[str] = None
    crimeScore: int = 0
    words: int = 0
    tuntutan: Optional[float] = None
    features: List[FeatureAttribution] = []
    aggravating: List[str] = []
    mitigating: List[str] = []
    highlights: List[str] = []
    source: str = "model"
    modelVersion: str = "V11_3way246"
    tier: str = "full_stacking"
    latencyMs: float = 0.0
    computeMs: float = 0.0
    warnings: List[str] = []
    statutoryBounds: Optional[Dict[str, Any]] = None
    reasoning: Optional[str] = None
    providerUsed: Optional[str] = None

# ==================== Health Schemas ====================

class ArtifactAuditItem(BaseModel):
    total_found: int
    total_missing: int
    found_files: List[str] = []
    missing_files: List[str] = []

class HealthResponse(BaseModel):
    status: str
    tier: str
    model_version: str
    sklearn_version: str
    artifacts: ArtifactAuditItem
    warnings: List[str] = []
    models: Optional[Dict[str, Any]] = None

# ==================== Metrics Schemas ====================

class ModelComparisonItem(BaseModel):
    model: str
    test_mae: float
    test_rmse: float
    test_r2: float
    type: str = "ML Model"

class MetricsResponse(BaseModel):
    best_model: str
    test_metrics: Dict[str, Any]
    comparison_table: List[ModelComparisonItem]
    leakage_audit: Dict[str, Any]
    eda_summary: Optional[Dict[str, Any]] = None
    generated_at: Optional[str] = None
