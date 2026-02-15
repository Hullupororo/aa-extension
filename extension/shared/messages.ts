import type { AutomationState, ParsedResume, VacancyInfo, TestQuestion } from './types';

export type MessageType =
  | 'START_AUTOMATION'
  | 'STOP_AUTOMATION'
  | 'PAUSE_AUTOMATION'
  | 'RESUME_AUTOMATION'
  | 'GET_STATE'
  | 'STATE_UPDATE'
  | 'STATE_UPDATE_FROM_CONTENT'
  | 'SET_RESUME'
  | 'GET_RESUME'
  | 'GENERATE_LETTER'
  | 'GENERATE_TEST_ANSWERS'
  | 'GENERATE_CHAT_ANSWER'
  | 'INCREMENT_STATS';

export interface StartAutomationMessage {
  type: 'START_AUTOMATION';
}

export interface StopAutomationMessage {
  type: 'STOP_AUTOMATION';
}

export interface PauseAutomationMessage {
  type: 'PAUSE_AUTOMATION';
}

export interface ResumeAutomationMessage {
  type: 'RESUME_AUTOMATION';
}

export interface GetStateMessage {
  type: 'GET_STATE';
}

export interface StateUpdateMessage {
  type: 'STATE_UPDATE';
  payload: AutomationState;
}

export interface SetResumeMessage {
  type: 'SET_RESUME';
  payload: ParsedResume;
}

export interface GetResumeMessage {
  type: 'GET_RESUME';
}

export interface GenerateLetterMessage {
  type: 'GENERATE_LETTER';
  payload: { vacancy: VacancyInfo };
}

export interface GenerateTestAnswersMessage {
  type: 'GENERATE_TEST_ANSWERS';
  payload: { vacancy: VacancyInfo; questions: TestQuestion[] };
}

export interface GenerateChatAnswerMessage {
  type: 'GENERATE_CHAT_ANSWER';
  payload: { question: string; context?: string };
}

export interface IncrementStatsMessage {
  type: 'INCREMENT_STATS';
  payload: { applied?: boolean; skipped?: boolean };
}

export interface StateUpdateFromContentMessage {
  type: 'STATE_UPDATE_FROM_CONTENT';
  payload: Partial<AutomationState>;
}

export type ExtensionMessage =
  | StartAutomationMessage
  | StopAutomationMessage
  | PauseAutomationMessage
  | ResumeAutomationMessage
  | GetStateMessage
  | StateUpdateMessage
  | StateUpdateFromContentMessage
  | SetResumeMessage
  | GetResumeMessage
  | GenerateLetterMessage
  | GenerateTestAnswersMessage
  | GenerateChatAnswerMessage
  | IncrementStatsMessage;
