const API_BASE = 'http://localhost:3010';

export interface InterviewStep {
    id: number;
    interviewFlowId: number;
    interviewTypeId: number;
    name: string;
    orderIndex: number;
}

export interface InterviewFlowResponse {
    interviewFlow: {
        positionName: string;
        interviewFlow: {
            id: number;
            description: string;
            interviewSteps: InterviewStep[];
        };
    };
}

export interface PositionCandidate {
    id: number;
    applicationId: number;
    fullName: string;
    currentInterviewStep: string;
    averageScore: number;
}

export const getInterviewFlow = async (positionId: number): Promise<InterviewFlowResponse> => {
    const response = await fetch(`${API_BASE}/position/${positionId}/interviewflow`);
    if (!response.ok) {
        throw new Error('Error al obtener el flujo de entrevistas');
    }
    return response.json();
};

export const getCandidatesByPosition = async (positionId: number): Promise<PositionCandidate[]> => {
    const response = await fetch(`${API_BASE}/position/${positionId}/candidates`);
    if (!response.ok) {
        throw new Error('Error al obtener los candidatos');
    }
    return response.json();
};

export const updateCandidateStage = async (
    candidateId: number,
    applicationId: number,
    newInterviewStepId: number
): Promise<void> => {
    const response = await fetch(`${API_BASE}/candidates/${candidateId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            applicationId: String(applicationId),
            currentInterviewStep: String(newInterviewStepId),
        }),
    });
    if (!response.ok) {
        throw new Error('Error al actualizar la fase del candidato');
    }
};
