import React, { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'react-bootstrap-icons';
import {
    getInterviewFlow,
    getCandidatesByPosition,
    updateCandidateStage,
    InterviewStep,
    PositionCandidate,
} from '../services/positionService';
import './Position.css';

const MAX_SCORE = 5;

const ScoreDots: React.FC<{ score: number }> = ({ score }) => {
    const filled = Math.min(MAX_SCORE, Math.max(0, Math.round(score)));
    return (
        <div className="score-dots">
            {Array.from({ length: MAX_SCORE }, (_, i) => (
                <span key={i} className={`score-dot ${i < filled ? 'filled' : ''}`} />
            ))}
        </div>
    );
};

const Position: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const positionId = Number(id);

    const [positionName, setPositionName] = useState('');
    const [steps, setSteps] = useState<InterviewStep[]>([]);
    const [candidates, setCandidates] = useState<PositionCandidate[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [draggingId, setDraggingId] = useState<number | null>(null);
    const [dragOverStepId, setDragOverStepId] = useState<number | null>(null);

    const loadData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [flowData, candidatesData] = await Promise.all([
                getInterviewFlow(positionId),
                getCandidatesByPosition(positionId),
            ]);

            const flow = flowData.interviewFlow;
            setPositionName(flow.positionName);
            setSteps(
                [...flow.interviewFlow.interviewSteps].sort((a, b) => a.orderIndex - b.orderIndex)
            );
            setCandidates(candidatesData);
        } catch (err) {
            const isNetworkError = err instanceof TypeError;
            setError(
                isNetworkError
                    ? 'No se pudo conectar con el servidor. Asegúrate de que el backend esté ejecutándose en http://localhost:3010'
                    : 'No se pudo cargar la información de la posición.'
            );
        } finally {
            setLoading(false);
        }
    }, [positionId]);

    useEffect(() => {
        if (!isNaN(positionId)) {
            loadData();
        }
    }, [positionId, loadData]);

    const getCandidatesForStep = (stepName: string) =>
        candidates.filter((c) => c.currentInterviewStep === stepName);

    const handleDragStart = (e: React.DragEvent, candidate: PositionCandidate) => {
        setDraggingId(candidate.applicationId);
        e.dataTransfer.setData('application/json', JSON.stringify(candidate));
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragEnd = () => {
        setDraggingId(null);
        setDragOverStepId(null);
    };

    const handleDragOver = (e: React.DragEvent, stepId: number) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        setDragOverStepId(stepId);
    };

    const handleDragLeave = () => {
        setDragOverStepId(null);
    };

    const handleDrop = async (e: React.DragEvent, targetStep: InterviewStep) => {
        e.preventDefault();
        setDragOverStepId(null);

        const raw = e.dataTransfer.getData('application/json');
        if (!raw) return;

        const candidate: PositionCandidate = JSON.parse(raw);
        if (candidate.currentInterviewStep === targetStep.name) return;

        const previousStep = candidate.currentInterviewStep;
        setCandidates((prev) =>
            prev.map((c) =>
                c.applicationId === candidate.applicationId
                    ? { ...c, currentInterviewStep: targetStep.name }
                    : c
            )
        );

        try {
            await updateCandidateStage(candidate.id, candidate.applicationId, targetStep.id);
        } catch {
            setCandidates((prev) =>
                prev.map((c) =>
                    c.applicationId === candidate.applicationId
                        ? { ...c, currentInterviewStep: previousStep }
                        : c
                )
            );
            setError('No se pudo actualizar la fase del candidato.');
        }
    };

    if (loading) {
        return <div className="position-loading">Cargando...</div>;
    }

    if (error && !positionName) {
        return <div className="position-error">{error}</div>;
    }

    return (
        <div className="position-page">
            <div className="position-header">
                <Link to="/positions" className="position-back-link" aria-label="Volver al listado">
                    <ArrowLeft size={28} />
                </Link>
                <h1 className="position-title">{positionName}</h1>
            </div>

            {error && <div className="position-error mb-3">{error}</div>}

            <div className="kanban-board">
                {steps.map((step) => (
                    <div key={step.id} className="kanban-column">
                        <div className="kanban-column-header">{step.name}</div>
                        <div
                            className={`kanban-column-body ${dragOverStepId === step.id ? 'drag-over' : ''}`}
                            onDragOver={(e) => handleDragOver(e, step.id)}
                            onDragLeave={handleDragLeave}
                            onDrop={(e) => handleDrop(e, step)}
                        >
                            {getCandidatesForStep(step.name).map((candidate) => (
                                <div
                                    key={candidate.applicationId}
                                    className={`candidate-card ${draggingId === candidate.applicationId ? 'dragging' : ''}`}
                                    draggable
                                    onDragStart={(e) => handleDragStart(e, candidate)}
                                    onDragEnd={handleDragEnd}
                                >
                                    <div className="candidate-name">{candidate.fullName}</div>
                                    <ScoreDots score={candidate.averageScore} />
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Position;
