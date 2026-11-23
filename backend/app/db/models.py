import uuid
from datetime import datetime, timezone
from typing import Any, Dict

from sqlalchemy import Boolean, Column, DateTime, Float, Integer, JSON, String
from app.db.session import Base


class AssessmentRecord(Base):
    __tablename__ = "assessments"

    id = Column(String(36), primary_key=True, index=True, default=lambda: str(uuid.uuid4()))
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        index=True,
        nullable=False,
    )
    vehicle_id = Column(String(64), nullable=False, default="VEH-UNKNOWN", index=True)
    vehicle_make_model = Column(String(128), nullable=False, default="Vehicle (Standard)")
    vehicle_category = Column(String(32), nullable=False, default="sedan", index=True)
    media_type = Column(String(32), nullable=False, default="image")
    image_filename = Column(String(256), nullable=False)
    image_path = Column(String(512), nullable=False)
    predicted_class = Column(String(32), nullable=False, index=True)
    confidence = Column(Float, nullable=False)
    class_probabilities = Column(JSON, nullable=False)
    inference_time_ms = Column(Float, nullable=False)
    target_architecture = Column(String(128), nullable=False, default="MobileNetV2 (224x224 RGB)")
    is_trained_inference = Column(Boolean, nullable=False, default=True)
    estimates = Column(JSON, nullable=False)
    report_path = Column(String(512), nullable=True)

    # 3-Stage Hybrid Pipeline Additions
    detected_brand = Column(String(64), nullable=True)
    detected_model = Column(String(64), nullable=True)
    detected_segment = Column(String(32), nullable=True)
    vehicle_confidence = Column(Float, nullable=True)
    detected_registration = Column(String(32), nullable=True)
    identification_source = Column(String(64), nullable=True, default="local_fallback")
    matched_catalog_vehicle = Column(String(128), nullable=True)
    pricing_engine = Column(String(64), nullable=True, default="trained_indian_car_ml_model")
    damage_probability = Column(Float, nullable=True)
    decision_rule = Column(String(64), nullable=True, default="direct_argmax")
    damaged_panels_json = Column(JSON, nullable=True)
    damage_observations = Column(String(512), nullable=True)
    visual_severity = Column(String(32), nullable=True)
    decision_source = Column(String(64), nullable=True, default="hybrid_cnn_vlm_ensemble")

    # Computer Vision Explainability & Walkaround Video Additions
    gradcam_path = Column(String(512), nullable=True)
    video_duration_sec = Column(Float, nullable=True)
    frames_analyzed = Column(Integer, nullable=True)
    keyframes_json = Column(JSON, nullable=True)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "success": True,
            "assessment_id": self.id,
            "id": self.id,
            "media_type": self.media_type,
            "filename": self.image_filename,
            "image_filename": self.image_filename,
            "image_path": self.image_path,
            "gradcam_path": self.gradcam_path,
            "gradcam_url": f"/api/v1/assessments/{self.id}/gradcam" if self.gradcam_path else None,
            "video_duration_sec": self.video_duration_sec,
            "frames_analyzed": self.frames_analyzed,
            "keyframes": self.keyframes_json or [],
            "timestamp": self.created_at.isoformat() if self.created_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "vehicle_id": self.vehicle_id,
            "vehicle_identifier": self.vehicle_id,
            "vehicle_make_model": self.vehicle_make_model,
            "vehicle_category": self.vehicle_category,
            "overall_severity": self.predicted_class,
            "predicted_class": self.predicted_class,
            "confidence": round(float(self.confidence), 4),
            "class_probabilities": self.class_probabilities,
            "inference_time_ms": round(float(self.inference_time_ms), 2),
            "target_architecture": self.target_architecture,
            "is_trained_inference": self.is_trained_inference,
            "estimates": self.estimates,
            "report_path": self.report_path,
            "detected_brand": self.detected_brand,
            "detected_model": self.detected_model,
            "detected_segment": self.detected_segment,
            "vehicle_confidence": round(float(self.vehicle_confidence), 4) if self.vehicle_confidence is not None else None,
            "detected_registration": self.detected_registration,
            "identification_source": self.identification_source,
            "matched_catalog_vehicle": self.matched_catalog_vehicle,
            "pricing_engine": self.pricing_engine,
            "damage_probability": round(float(self.damage_probability), 4) if self.damage_probability is not None else None,
            "decision_rule": self.decision_rule,
            "damaged_panels": self.damaged_panels_json or [],
            "damage_observations": self.damage_observations,
            "visual_severity": self.visual_severity,
            "decision_source": self.decision_source or "hybrid_cnn_vlm_ensemble",
        }
