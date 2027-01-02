/*
 * Copyright (c) 2022-2024 Alibaba Group Holding Ltd.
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
package com.alibaba.higress.sdk.model.ai;

import java.util.Arrays;
import java.util.Collections;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

import com.alibaba.higress.sdk.exception.ValidationException;

public class AiRouteFallbackConfigTest {

    private static AiRouteFallbackConfig config(String... responseCodes) {
        return AiRouteFallbackConfig.builder()
            .enabled(true)
            .upstreams(Collections.singletonList(AiUpstream.builder().provider("test-provider").build()))
            .responseCodes(Arrays.asList(responseCodes))
            .build();
    }

    @Test
    public void acceptsCategoryCodes() {
        Assertions.assertDoesNotThrow(() -> config("4xx", "5xx").validate());
    }

    @Test
    public void acceptsExactCodes() {
        Assertions.assertDoesNotThrow(() -> config("400", "404", "429", "500", "599").validate());
    }

    @Test
    public void rejectsExactCodeAboveRange() {
        ValidationException exception = Assertions.assertThrows(ValidationException.class,
            () -> config("600").validate());
        Assertions.assertTrue(exception.getMessage().contains("invalid response code: 600"),
            "unexpected message: " + exception.getMessage());
    }

    @Test
    public void rejectsExactCodeBelowRange() {
        ValidationException exception = Assertions.assertThrows(ValidationException.class,
            () -> config("399").validate());
        Assertions.assertTrue(exception.getMessage().contains("invalid response code: 399"),
            "unexpected message: " + exception.getMessage());
    }

    @Test
    public void reportsOriginalInputValueInErrorMessage() {
        ValidationException exception = Assertions.assertThrows(ValidationException.class,
            () -> config(" 600 ").validate());
        Assertions.assertTrue(exception.getMessage().contains("invalid response code:  600 "),
            "unexpected message: " + exception.getMessage());
    }

    @Test
    public void rejectsNonNumericCode() {
        Assertions.assertThrows(ValidationException.class, () -> config("abc").validate());
        Assertions.assertThrows(ValidationException.class, () -> config("40x").validate());
        Assertions.assertThrows(ValidationException.class, () -> config("4").validate());
        Assertions.assertThrows(ValidationException.class, () -> config("99").validate());
    }

    @Test
    public void rejectsUnknownCategory() {
        Assertions.assertThrows(ValidationException.class, () -> config("3xx").validate());
    }

    @Test
    public void normalizesCategoryCase() {
        AiRouteFallbackConfig config = config("4XX");
        Assertions.assertDoesNotThrow(config::validate);
        Assertions.assertEquals(Collections.singletonList("4xx"), config.getResponseCodes());
    }

    @Test
    public void trimsWhitespace() {
        AiRouteFallbackConfig config = config(" 404 ");
        Assertions.assertDoesNotThrow(config::validate);
        Assertions.assertEquals(Collections.singletonList("404"), config.getResponseCodes());
    }

    @Test
    public void deduplicatesAfterNormalization() {
        AiRouteFallbackConfig config = config("4xx", "4XX", "4xx");
        Assertions.assertDoesNotThrow(config::validate);
        Assertions.assertEquals(Collections.singletonList("4xx"), config.getResponseCodes());
    }

    @Test
    public void keepsCategoryAndExactSideBySide() {
        AiRouteFallbackConfig config = config("4xx", "404");
        Assertions.assertDoesNotThrow(config::validate);
        Assertions.assertEquals(Arrays.asList("4xx", "404"), config.getResponseCodes());
    }
}
