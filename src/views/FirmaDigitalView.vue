<template>
  <div class="firma-digital-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Firma Digital</h1>
        <p class="page-subtitle">Firme documentos PDF con token criptográfico o certificado digital (Jacobitus Escritorio - ADSIB)</p>
      </div>
      <div class="header-actions">
        <div class="download-wrap">
          <button class="btn btn-secondary btn-download" @click="showDownloadMenu = !showDownloadMenu" title="Descargar e instalar Jacobitus">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Descargar Jacobitus
            <svg class="chevron" :class="{ open: showDownloadMenu }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>
          <div v-if="showDownloadMenu" class="menu-backdrop" @click="showDownloadMenu = false"></div>
          <div v-if="showDownloadMenu" class="download-menu card">
            <a
              v-for="d in jacobitusDownloads"
              :key="d.label"
              :href="d.url"
              target="_blank"
              rel="noopener"
              download
              @click="showDownloadMenu = false"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
              <span class="menu-label">{{ d.label }}</span>
              <span class="menu-hint">{{ d.hint }}</span>
            </a>
            <a
              class="menu-oficial"
              :href="jacobitusOficialUrl"
              target="_blank"
              rel="noopener"
              @click="showDownloadMenu = false"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="2" y1="12" x2="22" y2="12"/>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
              </svg>
              <span class="menu-label">Página oficial</span>
              <span class="menu-hint">Versiones actuales</span>
            </a>
          </div>
        </div>
        <button class="btn btn-primary btn-levantar" @click="levantarJacobitus" title="Iniciar o detectar Jacobitus automáticamente">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
          </svg>
          Levantar Jacobitus
        </button>
        <div class="header-status">
          <div :class="['status-indicator', serverStatus ? 'online' : 'offline']">
            <span class="status-dot"></span>
            <span>
              <template v-if="!serverStatus">Desconectado</template>
              <template v-else-if="jacobitusMode === 'station'">Estación conectada</template>
              <template v-else>Servicio local</template>
            </span>
          </div>
          <span class="api-version">API v{{ apiVersion }}</span>
          <button class="btn-icon" @click="checkStatus" :disabled="loadingStatus" title="Verificar conexión">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="23 4 23 10 17 10"/>
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
            </svg>
          </button>
        </div>
      </div>
    </div>

    <div v-if="jacobitusMode === 'none'" class="remote-warning">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <div>
        <b>No se detecta el servicio de Jacobitus en este equipo.</b>
        <p>
          <b>1.</b> Abra Jacobitus Escritorio desde el menú Inicio / escritorio (icono en la barra de tareas).
          <b>2.</b> Si es la primera vez, acepte su certificado local abriendo
          <span class="mono">{{ jacobitusServiceUrl }}</span> y pulsando <b>Continuar</b>.
          <b>3.</b> Vuelva aquí y pulse <b>detectar</b>.
        </p>
      </div>
    </div>

    <div class="main-layout">
      <aside class="sidebar">
        <section class="card">
          <h3 class="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            Método de Firma
          </h3>
          <div class="method-options">
            <label :class="['method-option', { active: signMethod === 'token' }]">
              <input type="radio" v-model="signMethod" value="token" />
              <div class="method-content">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                <span class="method-label">Token Criptográfico</span>
                <span class="method-desc">USB / Smart Card</span>
              </div>
            </label>
            <label :class="['method-option', { active: signMethod === 'certificate' }]">
              <input type="radio" v-model="signMethod" value="certificate" />
              <div class="method-content">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>
                <span class="method-label">Certificado Local</span>
                <span class="method-desc">.p12 / .pfx</span>
              </div>
            </label>
          </div>
        </section>

        <section v-if="signMethod === 'token'" class="card">
          <h3 class="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            Configuración Token
          </h3>
          <div class="form-row">
            <div class="form-group">
              <label>Token</label>
              <select v-model.number="tokenSlot" @change="onTokenChange">
                <option v-for="token in tokens" :key="token.slot" :value="token.slot">
                  {{ token.name }}
                </option>
                <option v-if="tokens.length === 0" value="">Sin tokens</option>
              </select>
            </div>
            <div class="form-group small">
              <label>Slot</label>
              <input type="number" v-model.number="tokenSlot" min="1" />
            </div>
          </div>
          <div class="form-group">
            <label>PIN del Token</label>
            <div class="input-group">
              <input :type="showPin ? 'text' : 'password'" v-model="tokenPin" placeholder="Ingrese PIN" />
              <button class="btn-toggle-pin" @click="showPin = !showPin" type="button">
                {{ showPin ? '◉' : '○' }}
              </button>
            </div>
          </div>
          <button class="btn btn-secondary btn-block" @click="loadCertificates" :disabled="!tokenSlot || loadingCerts">
            <svg v-if="!loadingCerts" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            {{ loadingCerts ? 'Cargando...' : 'Cargar Certificados' }}
          </button>

          <div v-if="tokenCertificates.length" class="cert-list">
            <div
              v-for="cert in tokenCertificates"
              :key="cert.alias"
              :class="['cert-item', { selected: selectedCertAlias === cert.alias }]"
              @click="selectCertificate(cert)"
            >
              <div class="cert-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
              </div>
              <div class="cert-info">
                <span class="cert-name">{{ cert.titular?.CN || cert.alias }}</span>
                <span class="cert-detail">CI: {{ cert.titular?.uidNumber || 'N/A' }}</span>
                <span class="cert-detail">{{ cert.titular?.O || '' }}</span>
              </div>
            </div>
          </div>
        </section>

        <section v-else class="card">
          <h3 class="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            Certificado Digital
          </h3>
          <div class="form-group">
            <label>Archivo .p12 / .pfx</label>
            <div class="file-upload">
              <input type="file" ref="pkcs12Input" @change="handlePkcs12File" accept=".p12,.pfx" hidden />
              <button class="btn btn-secondary btn-block" @click="pkcs12Input?.click()">
                {{ pkcs12File ? pkcs12File.name : 'Seleccionar archivo' }}
              </button>
            </div>
          </div>
          <div class="form-group">
            <label>Contraseña</label>
            <input type="password" v-model="certPassword" placeholder="Contraseña del certificado" />
          </div>
          <button class="btn btn-secondary btn-block" @click="loadLocalCertificate" :disabled="!pkcs12Data || !certPassword">
            Cargar Certificado
          </button>

          <div v-if="localCertInfo" class="cert-info-box">
            <div class="cert-info-row">
              <span class="label">Sujeto:</span>
              <span>{{ localCertInfo.subject }}</span>
            </div>
            <div class="cert-info-row">
              <span class="label">Emisor:</span>
              <span>{{ localCertInfo.issuer }}</span>
            </div>
            <div class="cert-info-row">
              <span class="label">Vigencia:</span>
              <span>{{ formatDate(localCertInfo.notBefore) }} - {{ formatDate(localCertInfo.notAfter) }}</span>
            </div>
          </div>
        </section>
      </aside>

      <main class="content">
        <section class="card card-document">
          <div class="document-header">
            <h3 class="card-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
              Documento
            </h3>
            <div v-if="documentFile" class="document-info">
              <span class="file-name">{{ documentFile.name }}</span>
              <span class="file-size">{{ formatSize(documentFile.size) }}</span>
            </div>
          </div>

          <div
            v-if="!documentFile"
            class="dropzone"
            @dragover.prevent="dragover = true"
            @dragleave="dragover = false"
            @drop.prevent="handleDrop"
            :class="{ dragover }"
          >
            <input type="file" ref="fileInput" @change="handleFile" accept=".pdf" hidden />
            <div class="dropzone-content" @click="fileInput?.click()">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              <p class="dropzone-title">Arrastre el PDF aquí</p>
              <p class="dropzone-hint">o haga clic para seleccionar</p>
            </div>
          </div>

          <div v-else class="pdf-preview-container">
            <div class="pdf-preview-toolbar">
              <span class="page-info">{{ pdfPages }} página(s)</span>
              <span v-if="signatureInfo" class="signature-badge" :class="signatureInfo.hasSignatures ? 'has-signatures' : 'no-signatures'">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                {{ signatureInfo.hasSignatures ? signatureInfo.count + ' firma(s) detectada(s)' : 'Sin firmas' }}
              </span>
              <span v-if="signatureInfo?.hasSignatures" class="signature-detail" :class="signatureInfo.allValid ? 'valid' : 'invalid'">
                {{ signatureInfo.allValid ? 'Firmas válidas' : 'Requiere validación' }}
              </span>
            </div>
            <div class="pdf-preview-scroll">
              <iframe
                v-if="pdfObjectUrl"
                :src="pdfObjectUrl"
                class="pdf-iframe"
                title="Vista previa del PDF"
              ></iframe>
            </div>
          </div>

          <div v-if="documentFile" class="document-actions">
            <input type="file" ref="fileInputReplace" @change="handleFileReplace" accept=".pdf" hidden />
            <button class="btn btn-warning" @click="fileInputReplace?.click()">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="23 4 23 10 17 10"/>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
              </svg>
              Cambiar documento
            </button>
            <button class="btn btn-secondary" @click="previewOriginal">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              Previsualizar
            </button>
            <button class="btn btn-secondary" @click="downloadOriginal">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Descargar
            </button>
          </div>
        </section>

        <section class="sign-action">
          <button
            class="btn btn-primary btn-sign"
            @click="signDocument"
            :disabled="!canSign || loading"
          >
            <svg v-if="!loading" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            <span v-if="loading" class="spinner"></span>
            {{ loading ? 'Firmando documento...' : 'FIRMAR DOCUMENTO' }}
          </button>
        </section>

        <section v-if="signResult || signError" class="result-section">
          <div v-if="signResult" class="result-box success">
            <div class="result-header">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <div class="result-text">
                <h4>Documento firmado correctamente</h4>
                <p>{{ documentFile?.name }}</p>
              </div>
            </div>

            <div v-if="autoValidating" class="auto-validation">
              <span class="spinner-small"></span>
              <span>Validando firma...</span>
            </div>
            <div v-else-if="autoValidationResult" class="auto-validation" :class="autoValidationResult.valid ? 'valid' : 'invalid'">
              <svg v-if="autoValidationResult.valid" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
              <div>
                <span class="validation-title">{{ autoValidationResult.valid ? 'Firma Válida' : 'Firma Inválida' }}</span>
                <span class="validation-detail">{{ autoValidationResult.message }}</span>
              </div>
            </div>

            <div class="result-actions">
              <button class="btn btn-primary" @click="downloadSigned">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="7 10 12 15 17 10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                Descargar Firmado
              </button>
              <button class="btn btn-secondary" @click="previewSigned">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
                Previsualizar
              </button>
            </div>
          </div>

          <div v-if="signError" class="result-box error">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="15" y1="9" x2="9" y2="15"/>
              <line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
            <div class="result-text">
              <h4>Error al firmar</h4>
              <p>{{ signError }}</p>
            </div>
          </div>
        </section>

        <section class="card card-validate">
          <button class="validate-toggle" @click="showValidate = !showValidate">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline :points="showValidate ? '18 15 12 9 6 15' : '6 9 12 15 18 9'"/>
            </svg>
            <span>Validar Firma Existente</span>
          </button>
          <div v-if="showValidate" class="validate-content">
            <div class="validate-form">
              <select v-model="validateType">
                <option value="pdf">PDF</option>
                <option value="xml">XML</option>
                <option value="p7s">PKCS#7 (.p7s)</option>
              </select>
              <input type="file" @change="handleValidateFile" :accept="validateAccept" />
              <button class="btn btn-primary" @click="validateSignature" :disabled="!validateFile || validating">
                {{ validating ? 'Validando...' : 'Validar' }}
              </button>
            </div>

            <div v-if="validationResults.length" class="validation-results">
              <h4>Firmas encontradas: {{ validationResults.length }}</h4>
              <div v-for="(sig, idx) in validationResults" :key="idx" class="signature-card">
                <div class="sig-header">
                  <span class="sig-number">Firma #{{ idx + 1 }}</span>
                  <span :class="['sig-badge', sig.noModificado ? 'valid' : 'invalid']">
                    {{ sig.noModificado ? 'Válida' : 'Modificada' }}
                  </span>
                </div>
                <div class="sig-details">
                  <div v-if="sig.certificado">
                    <span class="label">Nombre:</span> {{ sig.certificado.nombreSignatario }}
                  </div>
                  <div v-if="sig.certificado">
                    <span class="label">CI:</span> {{ sig.certificado.ci }}
                  </div>
                  <div v-if="sig.fechaFirma">
                    <span class="label">Fecha:</span> {{ sig.fechaFirma }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>

    <div v-if="showPreviewModal" class="modal-overlay" @click.self="showPreviewModal = false">
      <div class="modal-content modal-large">
        <div class="modal-header">
          <h3>{{ modalTitle }}</h3>
          <button class="btn-icon" @click="showPreviewModal = false">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <iframe
            v-if="modalPdfUrl"
            :src="modalPdfUrl"
            class="pdf-iframe"
            title="Vista previa del PDF"
          ></iframe>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" @click="downloadModalPdf">Descargar</button>
          <button class="btn btn-secondary" @click="showPreviewModal = false">Cerrar</button>
        </div>
      </div>
    </div>

    <div v-if="showJacobitusModal" class="modal-overlay" @click.self="showJacobitusModal = false">
      <div class="modal-content modal-sm">
        <div class="modal-header">
          <h3>Jacobitus no está corriendo</h3>
          <button class="btn-icon" @click="showJacobitusModal = false">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="modal-body guide-body">
          <p class="guide-text">
            <b>Jacobitus Escritorio</b> debe estar instalado <b>y ejecutándose</b> en este equipo para firmar.
          </p>
          <ol class="guide-steps">
            <li>
              <template v-if="jacobitusMode === 'station'">Pulse <b>Abrir Jacobitus</b>,</template>
              <template v-else>Abra <b>Jacobitus Escritorio</b> desde el menú <b>Inicio</b> / escritorio</template>
              o ejecútelo manualmente.
            </li>
            <li>
              <b>Déjelo abierto</b> mientras firma (verá su icono en la barra de tareas).
            </li>
            <li>Conecte su token USB e ingrese el PIN cuando se le pida.</li>
            <li>
              <b>Vuelva a esta página</b>: la detección automática lo reconectará sola en unos segundos.
            </li>
          </ol>
          <p class="guide-text">
            Si es la primera vez, acepte el certificado del servicio local abriendo
            <a :href="jacobitusServiceUrl" target="_blank" rel="noopener">{{ jacobitusServiceUrl }}</a>
            y pulsando <b>Continuar</b> / <b>Avanzado</b>.
          </p>
          <div class="guide-downloads">
            <a
              v-for="d in jacobitusDownloads"
              :key="d.label"
              :href="d.url"
              target="_blank"
              rel="noopener"
              download
              class="btn btn-secondary btn-sm"
            >
              {{ d.label }}
            </a>
            <a class="btn btn-secondary btn-sm" :href="jacobitusOficialUrl" target="_blank" rel="noopener">
              Página oficial
            </a>
          </div>
        </div>
        <div class="modal-footer">
          <button
            class="btn btn-secondary"
            @click="jacobitusMode === 'station' ? abrirJacobitus() : abrirServicioLocal()"
            :disabled="jacobitusLaunching"
          >
            <template v-if="jacobitusMode === 'station'">{{ jacobitusLaunching ? 'Abriendo Jacobitus...' : 'Abrir Jacobitus' }}</template>
            <template v-else>Abrir servicio local</template>
          </button>
          <button class="btn btn-primary" @click="reintentarDetectar" :disabled="detectInFlight || jacobitusLaunching">
            {{ detectInFlight ? 'Detectando...' : 'Reintentar detectar' }}
          </button>
        </div>
        <p v-if="jacobitusLaunchError" class="guide-error">{{ jacobitusLaunchError }}</p>
        <p v-if="lastDiag && !jacobitusLaunchError" class="guide-diag">Diagnóstico: {{ lastDiag }}</p>
        <div class="guide-config">
          <button class="guide-config-toggle" @click="showJacConfig = !showJacConfig">
            {{ showJacConfig ? 'Ocultar' : 'Configuración (URL del servicio)' }}
          </button>
          <div v-if="showJacConfig" class="guide-config-body">
            <input v-model="jacobitusUrlInput" placeholder="https://localhost:9000" class="guide-config-input" />
            <button class="btn btn-secondary btn-sm" @click="guardarUrlJacobitus">Guardar y reintentar</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import {
  getStatus,
  getTokenConnected,
  getTokenData,
  firmarPdf,
  validarPdf,
  validarXml,
  validarPkcs7,
  launchJacobitus,
  fileToBase64,
  JacobitusError,
  detectJacobitusMode,
  getJacobitusServiceUrl,
  getJacobitusUrl,
  setJacobitusUrl,
} from '../services/jacobitus/jacobitusApi'
import {
  parsePkcs12ArrayBuffer,
  signPdfWithCertificate,
  arrayBufferToBase64,
} from '../services/jacobitus/certSigner'
import { getPdfSignatureInfo } from '../services/jacobitus/pdfPreview'

const serverStatus = ref(false)
const apiVersion = ref('')
const loadingStatus = ref(false)
const detectInFlight = ref(false)

const jacobitusDownloads = [
  {
    label: 'Windows (64 bits)',
    url: 'https://descargar.firmadigital.bo/jacobitus-escritorio/2.0.0/jacobitus-escritorio-2.0.0-x64.msi',
    hint: 'Instalador .msi',
  },
  {
    label: 'Windows (32 bits)',
    url: 'https://descargar.firmadigital.bo/jacobitus-escritorio/2.0.0/jacobitus-escritorio-2.0.0-x86.msi',
    hint: 'Instalador .msi',
  },
  {
    label: 'Linux (Deb/Ubuntu)',
    url: 'https://descargar.firmadigital.bo/jacobitus-escritorio/2.0.0/jacobitus-escritorio-2.0.0-x64.deb',
    hint: 'Paquete .deb',
  },
]
const jacobitusOficialUrl = 'https://firmadigital.bo/herramientas/jacobitus-escritorio/'

const showDownloadMenu = ref(false)
const showJacobitusModal = ref(false)
const jacobitusLaunching = ref(false)
const jacobitusLaunchError = ref('')
const jacobitusMode = ref<'local' | 'station' | 'none'>('none')
const lastDiag = ref('')
const jacobitusUrlInput = ref('')
const showJacConfig = ref(false)
let detectTimer: ReturnType<typeof setInterval> | null = null
let launchTimer: ReturnType<typeof setInterval> | null = null

const signMethod = ref<'token' | 'certificate'>('token')

const tokens = ref<any[]>([])
const tokenSlot = ref<number | ''>(1)
const tokenPin = ref('')
const showPin = ref(false)
const tokenCertificates = ref<any[]>([])
const selectedCertAlias = ref('')
const loadingCerts = ref(false)

const pkcs12Data = ref<Uint8Array | null>(null)
const pkcs12File = ref<File | null>(null)
const certPassword = ref('')
const localCertInfo = ref<any>(null)
const localCertPem = ref<string | null>(null)
const localKeyPem = ref<string | null>(null)

const documentFile = ref<File | null>(null)
const documentBase64 = ref<string | null>(null)
const dragover = ref(false)

const pdfObjectUrl = ref<string | null>(null)
const pdfPages = ref(0)
const signatureInfo = ref<any>(null)

const pkcs12Input = ref<HTMLInputElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const fileInputReplace = ref<HTMLInputElement | null>(null)

const loading = ref(false)
const signResult = ref<any>(null)
const signError = ref('')

const autoValidating = ref(false)
const autoValidationResult = ref<any>(null)

const showPreviewModal = ref(false)
const modalPdfUrl = ref<string | null>(null)
const modalTitle = ref('')
const modalDownloadFn = ref<(() => void) | null>(null)

const showValidate = ref(false)
const validateType = ref<'pdf' | 'xml' | 'p7s'>('pdf')
const validateFile = ref<File | null>(null)
const validating = ref(false)
const validationResults = ref<any[]>([])

const validateAccept = computed(() => {
  const map = { pdf: '.pdf', xml: '.xml', p7s: '.p7s' }
  return map[validateType.value]
})

const jacobitusServiceUrl = computed(() => getJacobitusServiceUrl())

const canSign = computed(() => {
  if (!documentFile.value || !documentBase64.value) return false
  if (signMethod.value === 'token') {
    return Boolean(tokenPin.value && selectedCertAlias.value && tokenSlot.value)
  } else {
    return Boolean(localCertPem.value && localKeyPem.value)
  }
})

async function tickDetection() {
  if (detectInFlight.value) return
  detectInFlight.value = true
  const wasOnline = serverStatus.value
  try {
    const det = await detectJacobitusMode()
    jacobitusMode.value = det.mode
    serverStatus.value = det.mode !== 'none'
    lastDiag.value = det.mode === 'none'
      ? 'No se encontró el servicio de Jacobitus (ni local ni estación de firma).'
      : ''
    if (serverStatus.value) {
      try {
        const data = await getStatus()
        apiVersion.value = data.datos?.api_version || apiVersion.value
      } catch (e: unknown) {
        console.error('[Jacobitus] No se pudo leer la versión:', e)
      }
    }
  } catch (e: unknown) {
    console.error('[Jacobitus] Verificación de estado falló:', e)
    jacobitusMode.value = 'none'
    serverStatus.value = false
    lastDiag.value = (e as Error).message
  } finally {
    detectInFlight.value = false
  }
  if (serverStatus.value && !wasOnline) {
    fetchTokens()
  }
}

async function checkStatus() {
  loadingStatus.value = true
  await tickDetection()
  loadingStatus.value = false
}

async function levantarJacobitus() {
  await tickDetection()
  if (serverStatus.value) return
  showJacobitusModal.value = true
}

function reintentarDetectar() {
  tickDetection()
}

function abrirServicioLocal() {
  const url = jacobitusServiceUrl.value
  if (url) {
    window.open(url, '_blank', 'noopener')
  }
}

function guardarUrlJacobitus() {
  const raw = jacobitusUrlInput.value.trim()
  setJacobitusUrl(raw)
  jacobitusUrlInput.value = getJacobitusUrl()
  showJacConfig.value = false
  reintentarDetectar()
}

function stopLaunchLoop() {
  if (launchTimer) {
    clearInterval(launchTimer)
    launchTimer = null
  }
}

async function abrirJacobitus() {
  if (jacobitusLaunching.value) return
  if (jacobitusMode.value !== 'station') {
    abrirServicioLocal()
    return
  }
  jacobitusLaunching.value = true
  jacobitusLaunchError.value = ''
  try {
    const res = await launchJacobitus()
    if (!res?.ok) {
      throw new Error('El servidor respondió pero no pudo abrir Jacobitus')
    }
  } catch (e: unknown) {
    const err = e as JacobitusError
    console.error('[Jacobitus] Error al intentar abrir:', err)
    jacobitusLaunchError.value =
      err.kind === 'network'
        ? 'No se pudo conectar con la estación de firma. Verifique que Jacobitus esté instalado y corriendo en este equipo.'
        : (err.message || 'No fue posible abrir Jacobitus automáticamente. Ábralo desde el menú Inicio.')
    jacobitusLaunching.value = false
    return
  }
  stopLaunchLoop()
  let tries = 0
  launchTimer = setInterval(async () => {
    tries += 1
    if (serverStatus.value || tries >= 10) {
      stopLaunchLoop()
      jacobitusLaunching.value = false
      return
    }
    await tickDetection()
  }, 2000)
}

function startAutoDetect() {
  if (detectTimer) return
  detectTimer = setInterval(tickDetection, 5000)
}

async function fetchTokens() {
  try {
    const data = await getTokenConnected()
    tokens.value = data.datos?.tokens || []
  } catch (e) {
    tokens.value = []
  }
}

function onTokenChange() {
  tokenCertificates.value = []
  selectedCertAlias.value = ''
}

async function loadCertificates() {
  if (!tokenSlot.value) return
  loadingCerts.value = true
  try {
    const data = await getTokenData(tokenSlot.value)
    tokenCertificates.value = data.datos?.data_token?.data || []
  } catch (e) {
    tokenCertificates.value = []
  } finally {
    loadingCerts.value = false
  }
}

function selectCertificate(cert: any) {
  selectedCertAlias.value = cert.alias
}

function handlePkcs12File(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    pkcs12File.value = file
    const reader = new FileReader()
    reader.onload = () => {
      pkcs12Data.value = new Uint8Array(reader.result as ArrayBuffer)
    }
    reader.readAsArrayBuffer(file)
  }
}

function loadLocalCertificate() {
  if (!pkcs12Data.value) return
  try {
    const result = parsePkcs12ArrayBuffer(pkcs12Data.value, certPassword.value)
    if (result.certPem && result.keyPem) {
      localCertInfo.value = result
      localCertPem.value = result.certPem
      localKeyPem.value = result.keyPem
    }
  } catch (e: any) {
    alert('Error al cargar certificado: ' + e.message)
  }
}

function handleDrop(e: DragEvent) {
  dragover.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file && file.name.toLowerCase().endsWith('.pdf')) {
    setDocumentFile(file)
  }
}

function handleFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    setDocumentFile(file)
  }
}

function handleFileReplace(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file && file.name.toLowerCase().endsWith('.pdf')) {
    setDocumentFile(file)
  }
  input.value = ''
}

async function setDocumentFile(file: File) {
  if (pdfObjectUrl.value) {
    URL.revokeObjectURL(pdfObjectUrl.value)
  }
  documentFile.value = file
  documentBase64.value = await fileToBase64(file)
  pdfObjectUrl.value = URL.createObjectURL(file)
  await nextTick()
  await detectSignatures()
}

async function detectSignatures() {
  if (!documentBase64.value) return
  try {
    const result = await getPdfSignatureInfo(documentBase64.value)
    pdfPages.value = result.numPages || 0
    signatureInfo.value = result
  } catch (e) {
    console.error('Error detectando firmas:', e)
    signatureInfo.value = null
  }
}

async function signDocument() {
  if (!documentBase64.value || typeof documentBase64.value !== 'string') {
    signError.value = 'Error: El documento no se cargó correctamente. Seleccione el PDF de nuevo.'
    return
  }

  if (signMethod.value === 'token') {
    if (!tokenSlot.value || typeof tokenSlot.value !== 'number') {
      signError.value = 'Error: Seleccione un token válido.'
      return
    }
    if (!tokenPin.value) {
      signError.value = 'Error: Ingrese el PIN del token.'
      return
    }
    if (!selectedCertAlias.value) {
      signError.value = 'Error: Seleccione un certificado.'
      return
    }
  }

  loading.value = true
  signError.value = ''
  signResult.value = null
  autoValidationResult.value = null

  try {
    if (signMethod.value === 'token') {
      const payload = {
        slot: Number(tokenSlot.value),
        pin: tokenPin.value,
        alias: selectedCertAlias.value,
        pdf: documentBase64.value,
      }

      const result = await firmarPdf(payload)

      if (result.finalizado) {
        signResult.value = result.datos.pdf_firmado
        await autoValidate(result.datos.pdf_firmado)
      } else {
        signError.value = result.mensaje || 'Error al firmar'
      }
    } else {
      const fileBuffer = await documentFile.value!.arrayBuffer()
      const pdfBytes = new Uint8Array(fileBuffer)
      const signedPdf = await signPdfWithCertificate(
        pdfBytes,
        localCertPem.value,
        localKeyPem.value,
        {}
      )
      signResult.value = signedPdf instanceof Uint8Array
        ? arrayBufferToBase64(signedPdf)
        : signedPdf
      await autoValidate(signResult.value)
    }
  } catch (e: any) {
    signError.value = 'Error: ' + e.message
  } finally {
    loading.value = false
  }
}

async function autoValidate(signedPdfBase64: string) {
  autoValidating.value = true
  autoValidationResult.value = null
  try {
    const result = await validarPdf(signedPdfBase64)
    autoValidationResult.value = {
      valid: result.finalizado,
      signatures: result.datos?.firmas || [],
      message: result.mensaje || (result.finalizado ? 'Firma válida' : 'Firma inválida')
    }
  } catch (e: any) {
    autoValidationResult.value = {
      valid: false,
      signatures: [],
      message: 'Error al validar: ' + e.message
    }
  } finally {
    autoValidating.value = false
  }
}

function previewOriginal() {
  if (!documentFile.value) return
  if (modalPdfUrl.value) URL.revokeObjectURL(modalPdfUrl.value)
  modalPdfUrl.value = URL.createObjectURL(documentFile.value)
  modalTitle.value = 'Previsualización del Documento Original'
  modalDownloadFn.value = downloadOriginal
  showPreviewModal.value = true
}

function downloadOriginal() {
  if (!documentFile.value) return
  const url = URL.createObjectURL(documentFile.value)
  const a = document.createElement('a')
  a.href = url
  a.download = documentFile.value.name
  a.click()
  URL.revokeObjectURL(url)
}

function downloadModalPdf() {
  if (modalDownloadFn.value) {
    modalDownloadFn.value()
  }
}

function downloadSigned() {
  if (!signResult.value) return

  let blob: Blob
  if (typeof signResult.value === 'string' && signResult.value.length > 100) {
    try {
      const binary = atob(signResult.value)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }
      blob = new Blob([bytes], { type: 'application/pdf' })
    } catch {
      blob = new Blob([signResult.value], { type: 'application/pdf' })
    }
  } else {
    blob = new Blob([signResult.value], { type: 'application/pdf' })
  }

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = documentFile.value?.name?.replace('.pdf', '_firmado.pdf') || 'documento_firmado.pdf'
  a.click()
  URL.revokeObjectURL(url)
}

function previewSigned() {
  if (!signResult.value) return

  let blob: Blob
  if (typeof signResult.value === 'string' && signResult.value.length > 100) {
    try {
      const binary = atob(signResult.value)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }
      blob = new Blob([bytes], { type: 'application/pdf' })
    } catch {
      blob = new Blob([signResult.value], { type: 'application/pdf' })
    }
  } else {
    blob = new Blob([signResult.value], { type: 'application/pdf' })
  }

  if (modalPdfUrl.value) URL.revokeObjectURL(modalPdfUrl.value)
  modalPdfUrl.value = URL.createObjectURL(blob)
  modalTitle.value = 'Previsualización del Documento Firmado'
  modalDownloadFn.value = downloadSigned
  showPreviewModal.value = true
}

function handleValidateFile(e: Event) {
  const input = e.target as HTMLInputElement
  validateFile.value = input.files?.[0] || null
}

async function validateSignature() {
  if (!validateFile.value) return
  validating.value = true
  validationResults.value = []
  try {
    const base64 = await fileToBase64(validateFile.value)
    let result: any
    switch (validateType.value) {
      case 'pdf': result = await validarPdf(base64); break
      case 'xml': result = await validarXml(base64); break
      case 'p7s': result = await validarPkcs7(base64); break
    }
    if (result.finalizado) {
      validationResults.value = result.datos?.firmas || []
    }
  } catch (e: any) {
    alert('Error: ' + e.message)
  } finally {
    validating.value = false
  }
}

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function formatDate(date: any) {
  if (!date) return 'N/A'
  return new Date(date).toLocaleDateString('es-BO')
}

onMounted(() => {
  jacobitusUrlInput.value = getJacobitusUrl()
  checkStatus()
  fetchTokens()
  startAutoDetect()
})

onUnmounted(() => {
  if (detectTimer) {
    clearInterval(detectTimer)
    detectTimer = null
  }
  stopLaunchLoop()
})

watch(serverStatus, (online) => {
  if (online) showJacobitusModal.value = false
})
</script>

<style scoped>
.firma-digital-page {
  max-width: 1440px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.header-status {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 24px;
  font-size: 0.9rem;
  font-weight: 500;
  background: var(--gray-100);
  color: var(--gray-500);
}

.status-indicator.online {
  background: var(--success-light);
  color: var(--success);
}

.status-indicator.offline {
  background: var(--danger-light);
  color: var(--danger);
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: currentColor;
}

.api-version {
  font-size: 0.85rem;
  color: var(--gray-500);
  font-family: monospace;
}

.remote-warning {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 16px 0;
  padding: 14px 16px;
  background: var(--danger-light);
  border: 1px solid var(--danger);
  color: var(--danger);
  border-radius: var(--radius-lg);
  font-size: 0.9rem;
}

.remote-warning svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.remote-warning p {
  margin: 4px 0 0 0;
  color: var(--gray-700);
}

.mono {
  font-family: monospace;
  font-weight: 600;
  background: rgba(26, 54, 93, 0.08);
  padding: 1px 5px;
  border-radius: 4px;
}

.main-layout {
  display: grid;
  grid-template-columns: 380px 1fr;
  gap: 24px;
}

.sidebar {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.download-wrap {
  position: relative;
}

.btn-download {
  position: relative;
  z-index: 1020;
}

.btn-download .chevron {
  transition: transform 0.2s;
}

.btn-download .chevron.open {
  transform: rotate(180deg);
}

.menu-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1010;
  background: transparent;
}

.download-menu.card {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 1030;
  min-width: 240px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.download-menu a {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius);
  text-decoration: none;
  color: var(--gray-700);
  font-size: 0.85rem;
  transition: background 0.2s;
}

.download-menu a:hover {
  background: var(--gray-100);
}

.download-menu a svg {
  flex-shrink: 0;
  color: var(--primary-light);
}

.download-menu .menu-label {
  font-weight: 500;
  white-space: nowrap;
}

.download-menu .menu-hint {
  margin-left: auto;
  font-size: 0.72rem;
  color: var(--gray-400);
  white-space: nowrap;
}

.download-menu .menu-oficial {
  margin-top: 4px;
  border-top: 1px solid var(--gray-200);
  padding-top: 8px;
}

.card {
  background: var(--white);
  border-radius: var(--radius-lg);
  padding: 20px;
  box-shadow: var(--shadow-md);
  border: 1px solid var(--gray-200);
}

.card-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 16px 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--gray-800);
  padding-bottom: 12px;
  border-bottom: 1px solid var(--gray-200);
}

.card-title svg {
  color: var(--primary-light);
}

.method-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.method-option {
  cursor: pointer;
}

.method-option input {
  display: none;
}

.method-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 16px 12px;
  border: 2px solid var(--gray-200);
  border-radius: var(--radius-md);
  transition: all 0.2s;
  text-align: center;
}

.method-content:hover {
  border-color: var(--primary-200);
  background: var(--primary-50);
}

.method-option.active .method-content {
  border-color: var(--primary-light);
  background: var(--primary-50);
}

.method-content svg {
  color: var(--gray-500);
}

.method-option.active .method-content svg {
  color: var(--primary-light);
}

.method-label {
  font-weight: 600;
  color: var(--gray-800);
  font-size: 0.9rem;
}

.method-desc {
  font-size: 0.8rem;
  color: var(--gray-500);
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 80px;
  gap: 12px;
}

.form-group {
  margin-bottom: 12px;
}

.form-group.small {
  margin-bottom: 12px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--gray-700);
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--gray-300);
  border-radius: var(--radius);
  font-size: 0.9rem;
  color: var(--gray-800);
  background: var(--white);
  transition: all 0.2s;
}

.form-group input:focus,
.form-group select:focus {
  outline: none;
  border-color: var(--primary-light);
  box-shadow: 0 0 0 3px var(--primary-50);
}

.input-group {
  display: flex;
  gap: 8px;
}

.input-group input {
  flex: 1;
}

.btn-toggle-pin {
  padding: 10px 12px;
  border: 1px solid var(--gray-300);
  border-radius: var(--radius);
  background: var(--gray-50);
  cursor: pointer;
  font-size: 1rem;
  color: var(--gray-600);
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border: none;
  border-radius: var(--radius);
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--primary);
  color: var(--white);
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-dark);
}

.btn-secondary {
  background: var(--gray-50);
  color: var(--gray-700);
  border: 1px solid var(--gray-300);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--gray-100);
}

.btn-warning {
  background: var(--warning);
  color: var(--white);
}

.btn-warning:hover:not(:disabled) {
  background: #b45309;
}

.btn-block {
  width: 100%;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 0.8rem;
}

.btn-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  background: var(--white);
  color: var(--gray-500);
  cursor: pointer;
  transition: all 0.2s;
}

.btn-icon:hover:not(:disabled) {
  background: var(--gray-100);
  color: var(--gray-700);
}

.cert-list {
  margin-top: 16px;
  max-height: 220px;
  overflow-y: auto;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
}

.cert-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  cursor: pointer;
  border-bottom: 1px solid var(--gray-100);
  transition: background 0.2s;
}

.cert-item:last-child {
  border-bottom: none;
}

.cert-item:hover {
  background: var(--gray-50);
}

.cert-item.selected {
  background: var(--primary-50);
  border-left: 3px solid var(--primary-light);
}

.cert-icon {
  color: var(--gray-400);
}

.cert-item.selected .cert-icon {
  color: var(--primary-light);
}

.cert-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cert-name {
  font-weight: 600;
  color: var(--gray-800);
  font-size: 0.9rem;
}

.cert-detail {
  font-size: 0.8rem;
  color: var(--gray-500);
}

.cert-info-box {
  margin-top: 12px;
  padding: 12px;
  background: var(--success-light);
  border: 1px solid var(--success);
  border-radius: var(--radius);
}

.cert-info-row {
  display: flex;
  gap: 8px;
  font-size: 0.85rem;
  margin-bottom: 4px;
  color: var(--gray-700);
}

.cert-info-row .label {
  font-weight: 600;
  color: var(--gray-700);
}

.content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.card-document {
  flex: 1;
  min-height: 500px;
  display: flex;
  flex-direction: column;
}

.document-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--gray-200);
}

.document-header .card-title {
  margin: 0;
  padding: 0;
  border: none;
}

.document-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.file-name {
  font-weight: 500;
  color: var(--gray-800);
}

.file-size {
  font-size: 0.85rem;
  color: var(--gray-500);
}

.dropzone {
  flex: 1;
  border: 2px dashed var(--gray-300);
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  min-height: 300px;
  color: var(--gray-400);
}

.dropzone:hover {
  border-color: var(--primary-light);
  background: var(--primary-50);
}

.dropzone.dragover {
  border-color: var(--primary-light);
  background: var(--primary-50);
}

.dropzone-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
}

.dropzone-title {
  font-size: 1.1rem;
  font-weight: 500;
  color: var(--gray-700);
  margin: 0;
}

.dropzone-hint {
  font-size: 0.9rem;
  color: var(--gray-400);
  margin: 0;
}

.pdf-preview-container {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.pdf-preview-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  margin-bottom: 12px;
}

.page-info {
  margin-left: auto;
  font-size: 0.85rem;
  color: var(--gray-500);
}

.pdf-preview-scroll {
  flex: 1;
  overflow: hidden;
  background: var(--gray-600);
  border-radius: var(--radius);
  display: flex;
  align-items: stretch;
  justify-content: center;
  min-height: 500px;
}

.pdf-iframe {
  width: 100%;
  height: 100%;
  min-height: 500px;
  border: none;
}

.signature-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
}

.signature-badge.has-signatures {
  background: var(--warning-light);
  color: var(--warning);
}

.signature-badge.no-signatures {
  background: var(--gray-100);
  color: var(--gray-500);
}

.signature-detail {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 12px;
}

.signature-detail.valid {
  background: var(--success-light);
  color: var(--success);
}

.signature-detail.invalid {
  background: var(--danger-light);
  color: var(--danger);
}

.document-actions {
  display: flex;
  gap: 12px;
  padding: 16px;
  border-top: 1px solid var(--gray-200);
}

.document-actions .btn {
  flex: 1;
}

.sign-action {
  display: flex;
  justify-content: center;
}

.btn-sign {
  padding: 16px 48px;
  font-size: 1.1rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  border-radius: var(--radius-lg);
  box-shadow: 0 4px 12px rgba(26, 54, 93, 0.3);
}

.btn-sign:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(26, 54, 93, 0.4);
}

.spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top-color: var(--white);
  animation: spin 1s linear infinite;
}

.spinner-small {
  width: 16px;
  height: 16px;
  border: 2px solid var(--primary-200);
  border-radius: 50%;
  border-top-color: var(--primary-light);
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.result-section {
  animation: slideIn 0.3s ease;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.result-box {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  border-radius: var(--radius-lg);
}

.result-box.success {
  background: var(--success-light);
  border: 1px solid var(--success);
  color: var(--success);
}

.result-box.error {
  background: var(--danger-light);
  border: 1px solid var(--danger);
  color: var(--danger);
}

.result-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.result-text h4 {
  margin: 0;
  font-size: 1.1rem;
  color: var(--gray-800);
}

.result-text p {
  margin: 4px 0 0 0;
  font-size: 0.9rem;
  color: var(--gray-500);
}

.auto-validation {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: var(--radius);
  background: var(--primary-50);
  border: 1px solid var(--primary-200);
  color: var(--primary);
}

.auto-validation.valid {
  background: var(--success-light);
  border-color: var(--success);
  color: var(--success);
}

.auto-validation.invalid {
  background: var(--danger-light);
  border-color: var(--danger);
  color: var(--danger);
}

.validation-title {
  display: block;
  font-weight: 600;
}

.validation-detail {
  display: block;
  font-size: 0.85rem;
  opacity: 0.9;
}

.result-actions {
  display: flex;
  gap: 12px;
}

.card-validate {
  padding: 0;
}

.validate-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 16px 20px;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--gray-700);
  text-align: left;
}

.validate-toggle:hover {
  background: var(--gray-50);
}

.validate-content {
  padding: 0 20px 20px;
  border-top: 1px solid var(--gray-200);
}

.validate-form {
  display: flex;
  gap: 12px;
  margin-top: 16px;
  align-items: center;
}

.validate-form select,
.validate-form input {
  padding: 10px 12px;
  border: 1px solid var(--gray-300);
  border-radius: var(--radius);
  font-size: 0.9rem;
  background: var(--white);
  color: var(--gray-800);
}

.validation-results {
  margin-top: 16px;
}

.validation-results h4 {
  margin: 0 0 12px 0;
  font-size: 0.9rem;
  color: var(--gray-700);
}

.signature-card {
  padding: 12px;
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  margin-bottom: 8px;
}

.sig-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.sig-number {
  font-weight: 600;
  color: var(--gray-800);
}

.sig-badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 500;
}

.sig-badge.valid {
  background: var(--success-light);
  color: var(--success);
}

.sig-badge.invalid {
  background: var(--danger-light);
  color: var(--danger);
}

.sig-details {
  font-size: 0.85rem;
  color: var(--gray-500);
}

.sig-details .label {
  font-weight: 500;
  color: var(--gray-700);
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 24px;
}

.modal-content {
  background: var(--white);
  border-radius: var(--radius-lg);
  width: 100%;
  max-width: 900px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
}

.modal-sm {
  max-width: 520px;
}

.modal-large {
  max-width: 1200px;
  height: 85vh;
}

.modal-large .modal-body {
  flex: 1;
  padding: 0;
  overflow: hidden;
}

.modal-large .pdf-iframe {
  width: 100%;
  height: 100%;
  min-height: unset;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid var(--gray-200);
}

.modal-header h3 {
  margin: 0;
  font-size: 1.1rem;
  color: var(--gray-800);
}

.modal-body {
  flex: 1;
  overflow: auto;
  padding: 24px;
  background: var(--gray-600);
  display: flex;
  align-items: flex-start;
  justify-content: center;
}

.modal-sm .modal-body {
  display: block;
  background: var(--white);
  padding: 20px 24px;
}

.guide-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.guide-text {
  font-size: 0.9rem;
  color: var(--gray-600);
  line-height: 1.6;
  margin: 0;
}

.guide-text a {
  color: var(--primary-light);
  font-family: monospace;
}

.guide-steps {
  margin: 0;
  padding-left: 20px;
  font-size: 0.9rem;
  color: var(--gray-700);
  line-height: 1.9;
}

.guide-downloads {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 4px;
}

.guide-downloads a {
  text-decoration: none;
}

.guide-error {
  margin: 0;
  padding: 12px 24px 16px;
  font-size: 0.85rem;
  color: var(--danger);
}

.guide-config {
  padding: 0 24px 12px;
}

.guide-config-toggle {
  background: none;
  border: none;
  padding: 0;
  font-size: 0.8rem;
  color: var(--gray-500);
  cursor: pointer;
  text-decoration: underline;
}

.guide-config-toggle:hover {
  color: var(--primary-light);
}

.guide-config-body {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 8px;
}

.guide-config-input {
  flex: 1;
  padding: 8px 10px;
  border: 1px solid var(--gray-300);
  border-radius: var(--radius);
  font-size: 0.85rem;
  font-family: monospace;
  color: var(--gray-800);
}

.guide-diag {
  margin: 0;
  padding: 0 24px 12px;
  font-size: 0.8rem;
  color: var(--gray-500);
  font-family: monospace;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  border-top: 1px solid var(--gray-200);
}

@media (max-width: 1100px) {
  .main-layout {
    grid-template-columns: 1fr;
  }
}
</style>