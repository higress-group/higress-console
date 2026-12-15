/*
 * Copyright (c) 2022-2023 Alibaba Group Holding Ltd.
 *
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with
 * the License. You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on
 * an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the
 * specific language governing permissions and limitations under the License.
 */
package com.alibaba.higress.console.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Collections;

import javax.validation.ValidationException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.alibaba.higress.console.controller.ai.AiRoutesController;
import com.alibaba.higress.console.controller.ai.LlmProvidersController;
import com.alibaba.higress.sdk.model.TlsCertificate;
import com.alibaba.higress.sdk.model.ai.AiRoute;
import com.alibaba.higress.sdk.model.ai.AiUpstream;
import com.alibaba.higress.sdk.model.ai.LlmProvider;
import com.alibaba.higress.sdk.model.ai.LlmProviderType;
import com.alibaba.higress.sdk.service.TlsCertificateService;
import com.alibaba.higress.sdk.service.ai.AiRouteService;
import com.alibaba.higress.sdk.service.ai.LlmProviderService;

/**
 * Verifies that the {@code PUT} endpoints reject a body name that disagrees with the URL name and fall back to the URL
 * name when the body omits it.
 */
class ControllerNameValidationTest {

    private static final String URL_NAME = "resource-a";
    private static final String BODY_NAME = "resource-b";

    private LlmProviderService llmProviderService;
    private TlsCertificateService tlsCertificateService;
    private AiRouteService aiRouteService;
    private LlmProvidersController llmProvidersController;
    private TlsCertificatesController tlsCertificatesController;
    private AiRoutesController aiRoutesController;

    @BeforeEach
    void setUp() {
        llmProviderService = mock(LlmProviderService.class);
        llmProvidersController = new LlmProvidersController();
        llmProvidersController.setLlmProviderService(llmProviderService);

        tlsCertificateService = mock(TlsCertificateService.class);
        tlsCertificatesController = new TlsCertificatesController();
        tlsCertificatesController.setTlsCertificateService(tlsCertificateService);

        aiRouteService = mock(AiRouteService.class);
        aiRoutesController = new AiRoutesController();
        aiRoutesController.setAiRouteService(aiRouteService);
    }

    @Test
    void llmProviderPutRejectsMismatchedBodyName() {
        LlmProvider provider = LlmProvider.builder().name(BODY_NAME).type(LlmProviderType.OPENAI).build();

        assertThrows(ValidationException.class, () -> llmProvidersController.put(URL_NAME, provider));

        verify(llmProviderService, never()).addOrUpdate(any());
    }

    @Test
    void llmProviderPutFallsBackToUrlNameWhenBodyNameIsMissing() {
        LlmProvider provider = LlmProvider.builder().type(LlmProviderType.OPENAI).build();
        when(llmProviderService.addOrUpdate(any())).thenAnswer(invocation -> invocation.getArgument(0));

        llmProvidersController.put(URL_NAME, provider);

        verify(llmProviderService).addOrUpdate(provider);
        assertEquals(URL_NAME, provider.getName());
    }

    @Test
    void tlsCertificatePutRejectsMismatchedBodyName() {
        TlsCertificate certificate = TlsCertificate.builder().name(BODY_NAME).build();

        assertThrows(com.alibaba.higress.sdk.exception.ValidationException.class,
            () -> tlsCertificatesController.put(URL_NAME, certificate));

        verify(tlsCertificateService, never()).update(any());
    }

    @Test
    void tlsCertificatePutFallsBackToUrlNameWhenBodyNameIsMissing() {
        TlsCertificate certificate = TlsCertificate.builder().build();
        when(tlsCertificateService.update(any())).thenAnswer(invocation -> invocation.getArgument(0));

        tlsCertificatesController.put(URL_NAME, certificate);

        verify(tlsCertificateService).update(certificate);
        assertEquals(URL_NAME, certificate.getName());
    }

    @Test
    void aiRoutePutRejectsMismatchedBodyName() {
        AiRoute route = validRouteWithName(BODY_NAME);

        assertThrows(ValidationException.class, () -> aiRoutesController.put(URL_NAME, route));

        verify(aiRouteService, never()).update(any());
    }

    @Test
    void aiRoutePutFallsBackToUrlNameWhenBodyNameIsMissing() {
        AiRoute route = validRouteWithName(null);
        when(aiRouteService.update(any())).thenAnswer(invocation -> invocation.getArgument(0));

        aiRoutesController.put(URL_NAME, route);

        verify(aiRouteService).update(route);
        assertEquals(URL_NAME, route.getName());
    }

    private static AiRoute validRouteWithName(String name) {
        AiUpstream upstream = AiUpstream.builder().provider("provider-a").weight(100).build();
        return AiRoute.builder().name(name).upstreams(Collections.singletonList(upstream)).build();
    }
}
