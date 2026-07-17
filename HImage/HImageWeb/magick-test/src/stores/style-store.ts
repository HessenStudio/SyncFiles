import { styleRegistry } from '../styles/registry'; import { create } from './store-utils'; import type { StyleParamValues } from '../engine/translation-types';
type StyleState = { selectedId: string; params: StyleParamValues; setStyle: (selectedId: string) => void; setParam: (key: string, value: string | number | boolean) => void };
export const styleStore = create<StyleState>((set, get) => ({ selectedId: styleRegistry[0].id, params: {}, setStyle: selectedId => set({ selectedId, params: {} }), setParam: (key, value) => set({ params: { ...get().params, [key]: value } }) }));
