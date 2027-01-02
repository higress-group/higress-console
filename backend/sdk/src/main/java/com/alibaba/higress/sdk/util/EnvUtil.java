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
package com.alibaba.higress.sdk.util;

public class EnvUtil {

    private EnvUtil() {
    }

    public static boolean getBooleanEnv(String name, boolean defaultValue) {
        String value = System.getenv(name);
        if (value == null) {
            return defaultValue;
        }
        return Boolean.parseBoolean(value);
    }

    /**
     * Reads a byte size configuration from the given environment variable. The value may be a plain byte count
     * or a number with a unit suffix, e.g. 104857600, 100M, 1G. A blank or invalid value falls back to the
     * given default value.
     *
     * @param name the name of the environment variable
     * @param defaultValue the value used when the environment variable is unset or invalid
     * @return the configured byte count
     */
    public static long getSizeEnv(String name, long defaultValue) {
        return ByteSizeUtil.resolve(System.getenv(name), defaultValue);
    }
}
