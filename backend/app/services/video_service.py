"""
OpenCV Walkaround Video Inspection Pipeline Service.

Implements production-grade video assessment matching engineering specifications:
  1. Strict video validation (container formats, size thresholds, zero-byte guards).
  2. Sequential frame decoding via cv2.VideoCapture.
  3. Blur rejection & sharpness analysis via OpenCV Laplacian operator (cv2.Laplacian).
  4. Temporal binning to extract 4-6 evenly distributed, crisp walkaround keyframes.
  5. Automatic raw video file cleanup to conserve storage.
  6. Stage-1 Vehicle Verification Gate on candidate keyframe (raising NonVehicleImageError if non-vehicle).
  7. Stage-2 Local MobileNetV2 multi-crop severity inference across all extracted keyframes.
  8. Worst-case peak damage aggregation and representative frame selection.
  9. Genuine Grad-CAM damage heatmap computation on the peak damage keyframe.
  10. Stage-3 Panel-Aware Indian Car Repair Cost calculation.
"""

import io
import os
import shutil
import time
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union

import cv2
import numpy as np
from PIL import Image

from app.config import PROJECT_ROOT, settings
from app.services.cost_service import cost_service
from app.services.gradcam_service import gradcam_service
from app.services.model_service import model_service
from app.services.vehicle_gate_service import NonVehicleImageError
from app.services.vehicle_identifier_service import vehicle_identifier_service

ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".avi", ".webm", ".mkv"}
SEVERITY_RANKS = {"severe": 3, "moderate": 2, "minor": 1, "undamaged": 0}


class VideoProcessingError(ValueError):
    """Raised when uploaded video fails decoding, duration, or structural validation."""
    pass


class VideoWalkaroundService:
    def __init__(self):
        self.frame_dir = (PROJECT_ROOT / "storage" / "temp_frames").resolve()
        self.upload_dir = (PROJECT_ROOT / "storage" / "uploads").resolve()
        self.frame_dir.mkdir(parents=True, exist_ok=True)
        self.upload_dir.mkdir(parents=True, exist_ok=True)

    def validate_video_file(self, filename: str, content_length: int) -> str:
        """Validates video container format, non-empty payload, and size threshold."""
        if content_length == 0:
            raise VideoProcessingError("Uploaded video payload is empty (0 bytes).")

        max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
        if content_length > max_bytes:
            raise VideoProcessingError(
                f"Video payload ({content_length / (1024*1024):.1f} MB) exceeds maximum allowed size "
                f"({settings.MAX_UPLOAD_SIZE_MB} MB)."
            )

        ext = Path(filename).suffix.lower()
        if ext not in ALLOWED_VIDEO_EXTENSIONS:
            allowed = ", ".join(sorted(ALLOWED_VIDEO_EXTENSIONS))
            raise VideoProcessingError(
                f"Unsupported video format '{ext}'. Accepted video formats: {allowed}."
            )
        return ext

    def extract_sharp_keyframes(
        self,
        video_path: Path,
        assessment_id: str,
        target_keyframes: int = 5,
        max_candidate_samples: int = 25,
    ) -> Tuple[List[Dict[str, Any]], float, int]:
        """
        Samples candidate frames, measures Laplacian variance sharpness,
        partitions video into equal temporal bins, and saves the sharpest frame per bin.
        Returns (keyframes_info, duration_sec, total_decoded_frames).
        """
        cap = cv2.VideoCapture(str(video_path))
        if not cap.isOpened():
            raise VideoProcessingError("Failed to decode video file with OpenCV VideoCapture.")

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)

        if total_frames <= 0 or fps <= 0:
            cap.release()
            raise VideoProcessingError(
                "Unable to determine valid frame count or frame rate from video metadata."
            )

        duration_sec = total_frames / fps
        if duration_sec < 0.5:
            cap.release()
            raise VideoProcessingError(
                f"Video duration ({duration_sec:.2f}s) is too short for a vehicle walkaround inspection (minimum 0.5s required)."
            )

        # Decide candidate sample indices evenly distributed across video
        sample_count = min(max_candidate_samples, total_frames)
        candidate_indices = np.linspace(0, total_frames - 1, num=sample_count, dtype=int)

        candidate_frames: List[Dict[str, Any]] = []

        for f_idx in candidate_indices:
            cap.set(cv2.CAP_PROP_POS_FRAMES, int(f_idx))
            ret, frame = cap.read()
            if not ret or frame is None:
                continue

            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            # Laplacian variance sharpness score: higher score = crisper image
            sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())
            t_sec = round(float(f_idx) / fps, 2)

            candidate_frames.append({
                "frame_index": int(f_idx),
                "timestamp_sec": t_sec,
                "sharpness": sharpness,
                "frame_bgr": frame,
            })

        cap.release()

        if not candidate_frames:
            raise VideoProcessingError("Could not extract any valid video frames from stream.")

        # Partition candidate frames into equal temporal bins (e.g. 5 bins: Front, Right-Front, Right-Rear, Rear, Left)
        num_bins = min(target_keyframes, len(candidate_frames))
        num_bins = max(1, num_bins)
        bin_size = len(candidate_frames) / float(num_bins)

        selected_candidates: List[Dict[str, Any]] = []
        for b in range(num_bins):
            start_idx = int(b * bin_size)
            end_idx = int((b + 1) * bin_size) if b < num_bins - 1 else len(candidate_frames)
            bin_slice = candidate_frames[start_idx:end_idx]
            if not bin_slice:
                continue
            # Pick sharpest candidate in this temporal bin
            sharpest_in_bin = max(bin_slice, key=lambda x: x["sharpness"])
            selected_candidates.append(sharpest_in_bin)

        # Save selected keyframes to storage/temp_frames/<assessment_id>/
        dest_dir = self.frame_dir / assessment_id
        dest_dir.mkdir(parents=True, exist_ok=True)

        keyframes_meta: List[Dict[str, Any]] = []
        for i, cand in enumerate(selected_candidates, start=1):
            frame_filename = f"frame_{i:02d}.jpg"
            frame_path = dest_dir / frame_filename

            # Save JPEG frame with quality 92
            cv2.imwrite(str(frame_path), cand["frame_bgr"], [cv2.IMWRITE_JPEG_QUALITY, 92])
            frame_bytes = frame_path.read_bytes()

            rel_path = f"storage/temp_frames/{assessment_id}/{frame_filename}"
            keyframes_meta.append({
                "keyframe_number": i,
                "frame_index": cand["frame_index"],
                "timestamp_sec": cand["timestamp_sec"],
                "filename": frame_filename,
                "path": str(frame_path),
                "rel_path": rel_path,
                "url": f"/api/v1/assessments/{assessment_id}/frames/{frame_filename}",
                "sharpness_score": round(cand["sharpness"], 2),
                "frame_bytes": frame_bytes,
            })

        return keyframes_meta, round(duration_sec, 2), len(candidate_frames)

    def process_walkaround_video(
        self,
        video_bytes: bytes,
        filename: str,
        assessment_id: Optional[str] = None,
        vehicle_category: str = "auto",
        vehicle_id: Optional[str] = None,
        vehicle_make_model: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Executes end-to-end walkaround video inspection pipeline:
          1. Validates video payload.
          2. Extracts sharp keyframes into storage/temp_frames/<assessment_id>/.
          3. Removes temp input video.
          4. Verifies vehicle via Stage 1 gate on sharpest frame.
          5. Runs MobileNetV2 severity inference across all keyframes.
          6. Selects representative peak-damage keyframe and generates Grad-CAM.
          7. Prices repair cost via Stage 3 Indian Car ML model.
        """
        start_time = time.perf_counter()
        aid = assessment_id or str(uuid.uuid4())
        ext = self.validate_video_file(filename, len(video_bytes))

        # 1. Save temp video file for OpenCV decoding
        temp_video_path = self.frame_dir / f"{aid}_temp{ext}"
        temp_video_path.write_bytes(video_bytes)

        try:
            # 2. Extract sharp keyframes
            keyframes, duration_sec, frames_analyzed = self.extract_sharp_keyframes(
                video_path=temp_video_path,
                assessment_id=aid,
                target_keyframes=5,
            )
        finally:
            # 3. Clean up raw video file immediately to prevent disk exhaustion
            if temp_video_path.is_file():
                try:
                    temp_video_path.unlink()
                except Exception:
                    pass

        if not keyframes:
            raise VideoProcessingError("No keyframes could be extracted from the video stream.")

        # 4. Stage-1 Vehicle Verification Gate on the overall sharpest keyframe
        sharpest_keyframe = max(keyframes, key=lambda k: k["sharpness_score"])
        try:
            gate_result = vehicle_identifier_service.identify_vehicle(
                sharpest_keyframe["frame_bytes"],
                filename=sharpest_keyframe["filename"],
            )
        except NonVehicleImageError:
            # If rejected, clean up extracted frames directory before re-raising
            shutil.rmtree(self.frame_dir / aid, ignore_errors=True)
            raise

        # 5. Stage-2 MobileNetV2 Multi-Crop Severity Inference across ALL keyframes
        per_frame_diagnoses = []
        for kf in keyframes:
            cnn_pred = model_service.predict(kf["frame_bytes"])
            pred_cls = cnn_pred["predicted_class"]
            kf_data = {
                "keyframe_number": kf["keyframe_number"],
                "frame_index": kf["frame_index"],
                "timestamp_sec": kf["timestamp_sec"],
                "filename": kf["filename"],
                "rel_path": kf["rel_path"],
                "url": kf["url"],
                "sharpness_score": kf["sharpness_score"],
                "predicted_class": pred_cls,
                "confidence": cnn_pred["confidence"],
                "damage_probability": cnn_pred.get("damage_probability", 0.0),
                "class_probabilities": cnn_pred["class_probabilities"],
                "inference_time_ms": cnn_pred["inference_time_ms"],
                "crop_count": cnn_pred.get("crop_count", 5),
                "decision_rule": cnn_pred.get("decision_rule", "direct_argmax"),
            }
            per_frame_diagnoses.append(kf_data)

        # 6. Peak-damage aggregation: pick keyframe with highest severity rank
        # If multiple have the same rank, pick the one with highest damage_probability / confidence
        peak_keyframe = max(
            per_frame_diagnoses,
            key=lambda x: (
                SEVERITY_RANKS.get(x["predicted_class"], 0),
                x.get("damage_probability", 0.0),
                x.get("confidence", 0.0),
            ),
        )

        # Find matching keyframe bytes
        peak_kf_obj = next(k for k in keyframes if k["keyframe_number"] == peak_keyframe["keyframe_number"])

        # Copy peak keyframe as primary assessment image in storage/uploads/
        primary_image_filename = f"{aid}.jpg"
        primary_image_dest = self.upload_dir / primary_image_filename
        primary_image_dest.write_bytes(peak_kf_obj["frame_bytes"])
        rel_image_path = f"storage/uploads/{primary_image_filename}"

        # 7. Compute Genuine Grad-CAM Heatmap on the peak-damage keyframe
        target_class_idx = SEVERITY_RANKS.get(peak_keyframe["predicted_class"], 0)
        # If undamaged, but damage mass exists, target damage class to reveal scuffs
        if target_class_idx == 0 and peak_keyframe.get("damage_probability", 0.0) >= 0.25:
            target_class_idx = 1  # default to minor damage layer for visualization

        gradcam_dest = self.upload_dir / f"{aid}_gradcam.jpg"
        gradcam_result = gradcam_service.generate_gradcam(
            image_input=peak_kf_obj["frame_bytes"],
            target_class_idx=target_class_idx,
            output_path=gradcam_dest,
            assessment_id=aid,
        )

        # Also store a copy in temp_frames dir for convenient frame access
        temp_gradcam_dest = self.frame_dir / aid / "gradcam.jpg"
        if gradcam_dest.is_file():
            shutil.copyfile(gradcam_dest, temp_gradcam_dest)

        # 8. Hybrid Ensemble Fusion for overall video diagnosis
        from app.api.inference import fuse_severity
        fused = fuse_severity(
            cnn_result={
                "predicted_class": peak_keyframe["predicted_class"],
                "confidence": peak_keyframe["confidence"],
                "class_probabilities": peak_keyframe["class_probabilities"],
                "damage_probability": peak_keyframe["damage_probability"],
                "decision_rule": peak_keyframe["decision_rule"],
            },
            vision_result=gate_result,
        )
        final_severity = fused["overall_severity"]

        # 9. Extract Vehicle Identity & Indian Catalog Pricing
        detected_brand = gate_result.get("brand")
        detected_model = gate_result.get("model")
        detected_segment = gate_result.get("body_segment") or "sedan"
        detected_plate = gate_result.get("registration_plate")
        vehicle_conf = gate_result.get("vehicle_confidence")
        id_source = gate_result.get("identification_source", "local_fallback")
        damaged_panels = gate_result.get("damaged_panels", [])
        damage_observations = gate_result.get("damage_observations", "")
        visual_severity = gate_result.get("visual_severity", "undamaged")

        cleaned_category = (vehicle_category or "auto").strip().lower()
        if cleaned_category != "auto" and cleaned_category in ["hatchback", "sedan", "suv", "luxury"]:
            effective_category = cleaned_category
        else:
            effective_category = detected_segment

        if vehicle_id and vehicle_id.strip() and vehicle_id.strip() not in ["MH-12-AB-3042", "auto"]:
            final_vehicle_id = vehicle_id.strip()
        elif detected_plate:
            final_vehicle_id = detected_plate
        else:
            final_vehicle_id = f"IND-VID-{aid[:6].upper()}"

        if vehicle_make_model and vehicle_make_model.strip() and vehicle_make_model.strip() not in ["Vehicle (Standard)", "auto"]:
            final_make_model = vehicle_make_model.strip()
        elif detected_brand and detected_model:
            final_make_model = f"{detected_brand} {detected_model}"
        else:
            final_make_model = gate_result.get("detected_subject") or "Indian Market Vehicle"

        # 10. Stage-3 Panel-Aware Indian Car Repair Cost calculation
        estimates = cost_service.calculate_repair_cost(
            severity=final_severity,
            vehicle_category=effective_category,
            brand=detected_brand,
            model=detected_model,
            class_probabilities=peak_keyframe["class_probabilities"],
            damage_probability=peak_keyframe.get("damage_probability"),
            damaged_panel_count=len(damaged_panels),
            estimated_ex_showroom_lakhs=gate_result.get("estimated_ex_showroom_lakhs"),
            brand_tier=gate_result.get("brand_tier"),
            damaged_panels=damaged_panels,
        )

        total_proc_time_ms = round((time.perf_counter() - start_time) * 1000.0, 2)

        # Prepare clean keyframes list for DB JSON storage & API response (strip raw bytes)
        clean_keyframes = []
        for k in per_frame_diagnoses:
            item = dict(k)
            item.pop("frame_bytes", None)
            clean_keyframes.append(item)

        return {
            "assessment_id": aid,
            "media_type": "video",
            "filename": filename,
            "image_filename": primary_image_filename,
            "image_path": rel_image_path,
            "gradcam_path": str(gradcam_dest) if gradcam_dest.is_file() else None,
            "gradcam_url": f"/api/v1/assessments/{aid}/gradcam",
            "video_duration_sec": duration_sec,
            "frames_analyzed": frames_analyzed,
            "keyframes": clean_keyframes,
            "peak_keyframe_number": peak_keyframe["keyframe_number"],
            "peak_keyframe_time_sec": peak_keyframe["timestamp_sec"],
            "final_severity": final_severity,
            "predicted_class": final_severity,
            "confidence": fused["fused_confidence"],
            "decision_source": fused["decision_source"],
            "fusion_rationale": fused["fusion_rationale"],
            "class_probabilities": peak_keyframe["class_probabilities"],
            "inference_time_ms": peak_keyframe["inference_time_ms"],
            "total_processing_time_ms": total_proc_time_ms,
            "target_architecture": "MobileNetV2 Multi-Crop (Walkaround Keyframe Aggregation)",
            "is_trained_inference": True,
            "estimates": estimates,
            "detected_brand": detected_brand,
            "detected_model": detected_model,
            "detected_segment": effective_category,
            "vehicle_confidence": vehicle_conf,
            "detected_registration": detected_plate,
            "identification_source": id_source,
            "matched_catalog_vehicle": estimates.get("matched_catalog_vehicle"),
            "pricing_engine": estimates.get("pricing_engine", "trained_indian_car_ml_model"),
            "damage_probability": peak_keyframe.get("damage_probability"),
            "decision_rule": peak_keyframe.get("decision_rule", "direct_argmax"),
            "damaged_panels": damaged_panels,
            "damage_observations": damage_observations,
            "visual_severity": visual_severity,
            "final_vehicle_id": final_vehicle_id,
            "final_make_model": final_make_model,
            "effective_category": effective_category,
            "gate_result": gate_result,
        }


# Singleton video walkaround service
video_service = VideoWalkaroundService()

