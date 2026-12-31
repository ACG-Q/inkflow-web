export interface SignPayloadInput {
  fields: Record<string, any>
  textLayerDataURL: string
  pageTextLayers: Record<string, string>
  recordId?: number
}

export function buildSignPayload(input: SignPayloadInput) {
  return {
    fields: input.fields,
    text_layer_data_url: input.textLayerDataURL,
    page_text_layers: input.pageTextLayers,
    record_id: input.recordId,
    paper_texture: true,
  }
}
