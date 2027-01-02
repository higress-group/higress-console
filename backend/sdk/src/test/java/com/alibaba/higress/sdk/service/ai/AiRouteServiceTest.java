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

import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import io.kubernetes.client.util.Yaml;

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

	private String render(List<String> responseCodes) {
		VelocityContext context = new VelocityContext();
		context.put("responseCodes", responseCodes);
		StringWriter writer = new StringWriter();
		routeFallbackEnvoyFilterConfigTemplate.merge(context, writer);
		return writer.toString();
	}

	private int countOccurrences(String text, String token) {
		int count = 0;
		int index = text.indexOf(token);
		while (index >= 0) {
			count++;
			index = text.indexOf(token, index + token.length());
		}
		return count;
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
	public void responseCodeExactTest() throws Exception {
		VelocityContext context = new VelocityContext();
		context.put("responseCodes", Collections.singletonList("404"));
		StringWriter writer = new StringWriter();
		routeFallbackEnvoyFilterConfigTemplate.merge(context, writer);
		String config = writer.toString();
		Assertions.assertTrue(config.contains("name: \"404_response\""));
		Assertions.assertTrue(config.contains("HttpResponseStatusCodeMatchInput"));
		Assertions.assertFalse(config.contains("HttpResponseStatusCodeClassMatchInput"));
		Assertions.assertTrue(config.contains("exact: \"404\""));
	}

	@Test
	public void responseCodeMixedTest() throws Exception {
		VelocityContext context = new VelocityContext();
		context.put("responseCodes", Arrays.asList("4xx", "404"));
		StringWriter writer = new StringWriter();
		routeFallbackEnvoyFilterConfigTemplate.merge(context, writer);
		String config = writer.toString();
		Assertions.assertTrue(config.contains("HttpResponseStatusCodeClassMatchInput"));
		Assertions.assertTrue(config.contains("HttpResponseStatusCodeMatchInput"));
		Assertions.assertTrue(config.contains("exact: \"4xx\"") && config.contains("exact: \"404\""));
	}

	@Test
	public void responseCodeSingleExactTest() throws Exception {
		VelocityContext context = new VelocityContext();
		context.put("responseCodes", Collections.singletonList("503"));
		StringWriter writer = new StringWriter();
		routeFallbackEnvoyFilterConfigTemplate.merge(context, writer);
		String config = writer.toString();
		Assertions.assertTrue(config.contains("name: \"503_response\""));
		Assertions.assertTrue(config.contains("HttpResponseStatusCodeMatchInput"));
		Assertions.assertFalse(config.contains("HttpResponseStatusCodeClassMatchInput"));
		Assertions.assertTrue(config.contains("exact: \"503\""));
	}

	/**
	 * A single response code must be rendered as a single_predicate, because Envoy rejects an or_matcher
	 * holding a single predicate. Multiple response codes must be rendered as an or_matcher.
	 */
	@Test
	public void responseCodeMatcherStructureTest() throws Exception {
		String single = render(Collections.singletonList("429"));
		Assertions.assertTrue(single.contains("single_predicate"));
		Assertions.assertFalse(single.contains("or_matcher"));
		Assertions.assertEquals(1, countOccurrences(single, "single_predicate"));

		String multiple = render(Arrays.asList("4xx", "404", "503"));
		Assertions.assertTrue(multiple.contains("or_matcher"));
		Assertions.assertEquals(3, countOccurrences(multiple, "single_predicate"));
	}

	/**
	 * A status code category must be matched with HttpResponseStatusCodeClassMatchInput.
	 */
	@Test
	public void responseCodeClassOnlyTest() throws Exception {
		String config = render(Collections.singletonList("5xx"));
		Assertions.assertTrue(config.contains("HttpResponseStatusCodeClassMatchInput"));
		Assertions.assertFalse(config.contains("HttpResponseStatusCodeMatchInput"));
		Assertions.assertTrue(config.contains("exact: \"5xx\""));
	}

	/**
	 * The rendered EnvoyFilter must be well-formed YAML without any leftover Velocity directive.
	 */
	@Test
	public void renderedConfigIsWellFormedYamlTest() throws Exception {
		List<List<String>> cases = Arrays.asList(
			Arrays.asList("4xx", "404"),
			Collections.singletonList("429"),
			Collections.singletonList("5xx"));
		for (List<String> responseCodes : cases) {
			String config = render(responseCodes);
			Object parsed = Yaml.getSnakeYaml(Object.class).loadAs(config, Object.class);
			Assertions.assertNotNull(parsed, "not a valid YAML for response codes: " + responseCodes);
			for (String directive : Arrays.asList("#if", "#else", "#end", "#foreach", "#set")) {
				Assertions.assertFalse(config.contains(directive),
					"leftover Velocity directive in output: " + directive);
			}
		}
	}

}
