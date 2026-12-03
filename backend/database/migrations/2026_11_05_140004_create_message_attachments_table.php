<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('message_attachments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('message_id')->constrained('messages')->cascadeOnDelete();
            $table->enum('type', ['image', 'file', 'code', 'audio'])->default('file');
            $table->string('name');
            $table->string('size_label');
            $table->text('url');
            $table->string('mime_type');
            $table->mediumText('preview_svg_data_uri')->nullable();
            $table->text('code_snippet')->nullable();
            $table->string('duration_label')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('message_attachments');
    }
};
