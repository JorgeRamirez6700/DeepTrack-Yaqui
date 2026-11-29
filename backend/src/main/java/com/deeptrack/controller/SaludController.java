package com.deeptrack.controller;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.dao.DataAccessException;
import org.springframework.web.bind.annotation.*;
import javax.sql.DataSource;
import java.util.Map;

@RestController
@RequestMapping("/api/salud")
public class SaludController {
    private final JdbcTemplate jdbc;
    public SaludController(DataSource ds) { jdbc=new JdbcTemplate(ds); jdbc.setQueryTimeout(3); }
    @GetMapping("/viva")
    public Map<String,String> viva(){ return Map.of("estado","OK"); }
    @GetMapping("/lista")
    public ResponseEntity<Map<String,String>> lista(){
        try {
            jdbc.queryForObject("select 1",Integer.class);
            for(String tabla : new String[]{"sonda","lectura","usuario","evento_auditoria"})
                jdbc.queryForObject("select count(*) from "+tabla+" where 1=0",Integer.class);
            return ResponseEntity.ok(Map.of("estado","OK"));
        } catch(DataAccessException ex) {
            return ResponseEntity.status(503).body(Map.of("estado","NO_DISPONIBLE"));
        }
    }
}
