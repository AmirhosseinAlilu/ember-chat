<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MessageAttachmentResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'type' => $this->type,
            'name' => $this->name,
            'sizeLabel' => $this->size_label,
            'url' => $this->url,
            'mimeType' => $this->mime_type,
            'previewSvgDataUri' => $this->preview_svg_data_uri,
            'codeSnippet' => $this->code_snippet,
            'durationLabel' => $this->duration_label,
        ];
    }
}
