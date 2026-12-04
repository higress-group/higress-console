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
package com.alibaba.higress.sdk.service.ai;

import org.apache.velocity.Template;
import org.apache.velocity.VelocityContext;
import org.apache.velocity.app.VelocityEngine;
import org.apache.velocity.runtime.RuntimeConstants;
import org.apache.velocity.runtime.resource.loader.ClasspathResourceLoader;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import com.alibaba.higress.sdk.model.ai.AiModelPredicate;
import com.alibaba.higress.sdk.model.route.RoutePredicateTypeEnum;
import com.alibaba.higress.sdk.service.kubernetes.KubernetesClientService;
import com.alibaba.higress.sdk.service.kubernetes.crd.istio.V1alpha3EnvoyFilter;

import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.regex.Pattern;

public class AiRouteServiceTest {

	private VelocityEngine velocityEngine;

	private Template routeFallbackEnvoyFilterConfigTemplate;

	@BeforeEach
	public void setUp() {
		this.velocityEngine = new VelocityEngine();
		velocityEngine.setProperty(RuntimeConstants.RESOURCE_LOADER, "classpath");
		velocityEngine.setProperty("classpath.resource.loader.class", ClasspathResourceLoader.class.getName());
		velocityEngine.init();
		this.routeFallbackEnvoyFilterConfigTemplate = velocityEngine.getTemplate(
				"/templates/envoyfilter-route-fallback.yaml", StandardCharsets.UTF_8.name());
	}

	@Test
	public void responseCodeIsNullTest() throws Exception {
		VelocityContext context = new VelocityContext();
		context.put("responseCodes", null);
		StringWriter writer = new StringWriter();
		routeFallbackEnvoyFilterConfigTemplate.merge(context, writer);
		String config = writer.toString();
		//System.out.println(config);
		Assertions.assertTrue(config.contains("name: \"4xx_response\"") && config.contains("name: \"5xx_response\""));
	}

	@Test
	public void responseCodeIsEmptyTest() throws Exception {
		VelocityContext context = new VelocityContext();
		context.put("responseCodes", Collections.emptyList());
		StringWriter writer = new StringWriter();
		routeFallbackEnvoyFilterConfigTemplate.merge(context, writer);
		String config = writer.toString();
		//System.out.println(config);
		Assertions.assertTrue(config.contains("name: \"4xx_response\"") && config.contains("name: \"5xx_response\""));
	}

	@Test
	public void responseCodeIs4xxTest() throws Exception {
		VelocityContext context = new VelocityContext();
		context.put("responseCodes", Collections.singletonList("4xx"));
		StringWriter writer = new StringWriter();
		routeFallbackEnvoyFilterConfigTemplate.merge(context, writer);
		String config = writer.toString();
		//System.out.println(config);
		Assertions.assertTrue(config.contains("name: \"4xx_response\""));
		Assertions.assertFalse(config.contains("name: \"5xx_response\""));
	}

	@Test
	public void responseCodeIs5xxTest() throws Exception {
		VelocityContext context = new VelocityContext();
		context.put("responseCodes", Collections.singletonList("5xx"));
		StringWriter writer = new StringWriter();
		routeFallbackEnvoyFilterConfigTemplate.merge(context, writer);
		String config = writer.toString();
		//System.out.println(config);
		Assertions.assertFalse(config.contains("name: \"4xx_response\""));
		Assertions.assertTrue(config.contains("name: \"5xx_response\""));
	}

	@Test
	public void responseCodeIs4xxAnd5xxTest() throws Exception {
		VelocityContext context = new VelocityContext();
		context.put("responseCodes", Arrays.asList("4xx", "5xx"));
		StringWriter writer = new StringWriter();
		routeFallbackEnvoyFilterConfigTemplate.merge(context, writer);
		String config = writer.toString();
		//System.out.println(writer);
		Assertions.assertTrue(config.contains("name: \"4xx_response\"") && config.contains("name: \"5xx_response\""));
	}

	@Test
	public void buildModelRoutingHeaderRegexShouldAnchorAtBothEndsTest() {
		AiRouteServiceImpl service = createServiceForRegexTest();
		String regex = service.buildModelRoutingHeaderRegex(
				Arrays.asList(equalModelPredicate("glm-5.3"), equalModelPredicate("kimi-k3")));
		Assertions.assertEquals("^(glm-5\\.3|kimi-k3)$", regex);

		Pattern pattern = Pattern.compile(regex);
		Assertions.assertTrue(pattern.matcher("glm-5.3").find());
		Assertions.assertTrue(pattern.matcher("kimi-k3").find());
		// The regression this guards against: "glm-5.3" must not swallow "glm-5.3-flash", otherwise the
		// request is routed to a provider that does not serve it.
		Assertions.assertFalse(pattern.matcher("glm-5.3-flash").find());
	}

	@Test
	public void buildModelRoutingHeaderRegexShouldKeepPrefixSemanticsTest() {
		AiRouteServiceImpl service = createServiceForRegexTest();
		AiModelPredicate prefixPredicate = new AiModelPredicate();
		prefixPredicate.setMatchType(RoutePredicateTypeEnum.PRE.name());
		prefixPredicate.setMatchValue("qwen");
		String regex = service
				.buildModelRoutingHeaderRegex(Arrays.asList(prefixPredicate, equalModelPredicate("kimi-k3")));
		Assertions.assertEquals("^(qwen.*|kimi-k3)$", regex);

		Pattern pattern = Pattern.compile(regex);
		Assertions.assertTrue(pattern.matcher("qwen3.7-max").find());
		Assertions.assertTrue(pattern.matcher("kimi-k3").find());
		Assertions.assertFalse(pattern.matcher("kimi-k3-turbo").find());
	}

	private AiRouteServiceImpl createServiceForRegexTest() {
		KubernetesClientService kubernetesClientService = Mockito.mock(KubernetesClientService.class);
		Mockito.when(kubernetesClientService.loadFromYaml(Mockito.anyString(), Mockito.eq(V1alpha3EnvoyFilter.class)))
				.thenReturn(new V1alpha3EnvoyFilter());
		return new AiRouteServiceImpl(null, kubernetesClientService, null, null, null);
	}

	private AiModelPredicate equalModelPredicate(String matchValue) {
		AiModelPredicate modelPredicate = new AiModelPredicate();
		modelPredicate.setMatchType(RoutePredicateTypeEnum.EQUAL.name());
		modelPredicate.setMatchValue(matchValue);
		return modelPredicate;
	}

}
