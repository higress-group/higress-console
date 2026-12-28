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
package com.alibaba.higress.sdk.model.ai;

import static com.alibaba.higress.sdk.constant.HigressConstants.VALID_FALLBACK_EXACT_RESPONSE_CODE_PATTERN;
import static com.alibaba.higress.sdk.constant.HigressConstants.VALID_FALLBACK_RESPONSE_CODES;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.apache.commons.collections4.CollectionUtils;
import org.apache.commons.lang3.StringUtils;

import com.alibaba.higress.sdk.exception.ValidationException;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "AI Route fallback configuration")
public class AiRouteFallbackConfig {

    @Schema(description = "Whether fallback is enabled")
    private Boolean enabled;
    @Schema(description = "Fallback upstreams. Only one upstream is allowed when fallbackStrategy is SEQ.")
    private List<AiUpstream> upstreams;
    @Schema(description = "Fallback strategy", ref = "AiRouteFallbackStrategy")
    private String fallbackStrategy;
    @Schema(description = "response codes that need fallback")
    private List<String> responseCodes;

    public void validate() {
        if (!Boolean.TRUE.equals(enabled)) {
            return;
        }
        if (StringUtils.isNotEmpty(fallbackStrategy)) {
            switch (fallbackStrategy) {
                case AiRouteFallbackStrategy.RANDOM:
                case AiRouteFallbackStrategy.SEQUENCE:
                    break;
                default:
                    throw new ValidationException("unknown fallback strategy: " + fallbackStrategy);
            }
        }
        if (CollectionUtils.isEmpty(upstreams)) {
            throw new ValidationException("upstreams cannot be empty when fallback is enabled.");
        }
        if (CollectionUtils.isEmpty(responseCodes)) {
            throw new ValidationException("response codes cannot be empty when fallback is enabled.");
        } else {
            // A status code category (such as 4xx and 5xx) is matched with HttpResponseStatusCodeClassMatchInput,
            // while an exact status code is matched with HttpResponseStatusCodeMatchInput. The EnvoyFilter
            // template picks the matching input type by the shape of each code, so no manual change is needed
            // here.
            Map<String, String> normalizedCodes = normalizeResponseCodes(responseCodes);
            for (Map.Entry<String, String> entry : normalizedCodes.entrySet()) {
                if (!isValidResponseCode(entry.getKey())) {
                    throw new ValidationException("invalid response code: " + entry.getValue()
                        + ". Only 4xx/5xx classes or exact status codes between 400 and 599 are supported.");
                }
            }
            this.responseCodes = new ArrayList<>(normalizedCodes.keySet());
        }
        upstreams.forEach(AiUpstream::validate);
    }

    /**
     * Normalize the given response codes. A code is trimmed first, then a status code category is lower-cased.
     * The returned map keeps the encounter order of the normalized codes and maps each of them to the original
     * value it was derived from.
     */
    private Map<String, String> normalizeResponseCodes(List<String> codes) {
        Map<String, String> normalizedCodes = new LinkedHashMap<>();
        for (String code : codes) {
            String trimmed = StringUtils.trimToEmpty(code);
            String lowerCased = trimmed.toLowerCase(Locale.ROOT);
            String normalized = VALID_FALLBACK_RESPONSE_CODES.contains(lowerCased) ? lowerCased : trimmed;
            if (!normalizedCodes.containsKey(normalized)) {
                normalizedCodes.put(normalized, code);
            }
        }
        return normalizedCodes;
    }

    private boolean isValidResponseCode(String code) {
        return VALID_FALLBACK_RESPONSE_CODES.contains(code)
            || VALID_FALLBACK_EXACT_RESPONSE_CODE_PATTERN.matcher(code).matches();
    }
}
