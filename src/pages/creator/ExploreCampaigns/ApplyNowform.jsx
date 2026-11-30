import React from "react";
import ApplyForm from "./ApplyForm";
import { useNavigate } from "react-router-dom";
import { creatorApplyToCampaign } from "../../../services/api/apiservices";
import { invalidateMyJobs } from "../../../services/tanstack/queryService";

export default function ApplyNowform() {
  const navigate = useNavigate();

  
  
  
  const onSubmit = async (campaignId, payload) => {
    try {
      await creatorApplyToCampaign(campaignId, payload);
      
      
      
      invalidateMyJobs();
      
      
      navigate("/creator/my-jobs");
    } catch (err) {
      console.error("Apply failed", err);
      throw err;
    }
  };

  return (
    <ApplyForm
      title="Apply Now"
      submitLabel="Submit Proposal"
      backLink="/creator/campaigns"
      backLabel="Explore Campaigns"
      onSubmit={onSubmit}
    />
  );
}
